"""Measure the departure of a partly occluded layer on a nearly frontal face."""

from itertools import combinations

import cv2
import numpy as np

from opening_distal_drive import contacting_digit
from opening_precontact import DIGITS, chain
from opening_visible_face import (
    partial_face_grids,
    cell_mask,
    face_rows,
    sticker_outlines,
    visible_face_material,
)


def outlined_face(image, tips):
    """Use a pair of neighboring sticker outlines to set the scale and axes."""
    center = np.median(tips, axis=0)
    outlines = [
        r
        for r in sticker_outlines(image, center)
        if min(r[2:4]) > 0.055 * image.shape[0]
        and max(r[2:4]) < 1.5 * min(r[2:4])
        and np.linalg.norm(center - r[:2]) < 0.25 * image.shape[0]
    ]
    best, grid = np.inf, None
    for left, right in combinations(sorted(outlines, key=lambda r: r[0]), 2):
        across = np.subtract(right[:2], left[:2])
        pitch = np.linalg.norm(across)
        if across[0] < 0.97 * pitch or not all(
            0.95 * max(r[2:4]) < pitch < 1.43 * max(r[2:4]) for r in (left, right)
        ):
            continue
        down = np.array([-across[1], across[0]])
        for origin in (left[:2], right[:2]):
            for offset in (-1, 0, 1):
                middle = np.asarray(origin) + offset * down
                error = np.linalg.norm(center - middle) / pitch
                if error < min(best, 0.8):
                    best, grid = error, (0, middle, across, down)
    return grid


def register_held(gray, row, visible, *, partial=False):
    mid, along, inward = row
    pitch = np.linalg.norm(along)
    mask = cell_mask(gray[0].shape, *row, [(x, y) for x in (-1, 0, 1) for y in (1, 2)]) & visible
    pts = cv2.goodFeaturesToTrack(gray[0], 60, 0.015, 3, mask=mask)
    if pts is None or len(pts) < 10:
        return
    src = pts[:, 0]
    tags = np.rint(np.linalg.solve(np.column_stack([along, inward]), (src - mid).T).T)
    for image in gray[1:]:
        opts = dict(winSize=(13, 13), maxLevel=2)
        dst, ok, _ = cv2.calcOpticalFlowPyrLK(gray[0], image, src, None, **opts)
        back, found, _ = cv2.calcOpticalFlowPyrLK(image, gray[0], dst, None, **opts)
        tracked = (ok & found).ravel().astype(bool) & (np.linalg.norm(back - src, axis=1) < 1.5)
        if tracked.sum() < 8:
            return
        fit, inliers = cv2.estimateAffinePartial2D(
            src[tracked], dst[tracked], ransacReprojThreshold=max(0.8, 0.033 * pitch)
        )
        if fit is None or inliers.sum() < 6 or inliers.mean() < (0.38 if partial else 0.48):
            return
        held = tags[tracked][inliers.ravel().astype(bool)]
        if (
            len(np.unique(held, axis=0)) < (2 if partial else 3)
            or np.ptp(src[tracked][inliers.ravel().astype(bool)], axis=0).max() < 0.58 * pitch
        ):
            return
        yield fit


def strip_shifts(labs, fits, row, visible, *, partial=False):
    mid, along, inward = row
    # Each half-cell includes one boundary and the material immediately inside
    # it. A partly covered column can still expose both ends of one sticker.
    x, y = np.meshgrid(np.linspace(-0.28, 0.28, 17), np.linspace(-0.23, 0.23, 7))
    centers = np.arange(-1, 2)[:, None] + np.array([-0.28, 0.28])
    xy = mid + (centers.ravel()[:, None, None, None] + x[:, :, None]) * along + y[:, :, None] * inward
    xy = xy.reshape(6, -1, 2).astype(np.float32)

    def sample(image, coordinates):
        return cv2.remap(
            image,
            coordinates[..., 0].astype(np.float32),
            coordinates[..., 1].astype(np.float32),
            cv2.INTER_LINEAR,
        )

    valid = sample(visible, xy) > 250
    ref = sample(labs[0], xy).astype(np.float32)
    offsets = np.arange(-24, 25, dtype=np.float32) * 0.025
    sample_grid = xy[None] + offsets[:, None, None, None] * along
    values = []
    for image, fit in zip(labs[1:], fits):
        grid = (sample_grid @ fit[:, :2].T + fit[:, 2]).reshape(len(offsets) * 6, -1, 2)
        color = sample(image, grid).reshape(len(offsets), *ref.shape)
        loss = (abs(color - ref).mean(axis=3) * valid).sum(axis=2) / np.maximum(1, valid.sum(axis=1))
        peaks = loss.argmin(axis=0)
        values.append((offsets[peaks], loss[24] - loss.min(axis=0)))
    (prior, _), (first, gain), (later, follow_gain) = values
    coverage = valid.mean(axis=1)
    material = coverage > 0.68
    if partial:
        material |= (coverage > 0.40) & (gain > 2.0) & (follow_gain > 4.0)
    for sign in (-1, 1):
        motion = sign * first
        strong = (
            material
            & (abs(prior) <= 0.08)
            & (motion >= 0.024)
            & (motion > abs(prior) + 0.014)
            & (gain > 0.28)
            & (sign * later >= np.maximum(0.17, 1.6 * motion))
            & (follow_gain > 1.5)
        )
        cells = strong.reshape(3, 2)
        neighboring = (cells.any(axis=1)[:-1] & cells.any(axis=1)[1:]).any()
        # When one edge disappears behind the finger on the second exposure,
        # demand a strong initial displacement at both visible edges and a
        # continuing track at the other edge.
        paired_edges = (valid.mean(axis=1) > 0.68) & (abs(prior) < 0.085)
        one_exposed = (
            cells.any(axis=1)
            & paired_edges.reshape(3, 2).all(axis=1)
            & (motion.reshape(3, 2).min(axis=1) > 0.12)
            & (gain.reshape(3, 2).min(axis=1) > 2.0)
        ).any()
        if neighboring or one_exposed:
            yield sign, neighboring


def moving_digit(row, sign, fit, poses, paths, size):
    mid, along, _ = row
    pitch = np.linalg.norm(along)
    winners = set()
    for end in (-1, 1):
        digit = contacting_digit(mid + end * 1.5 * along, pitch, poses, paths[:2], size)
        if not digit:
            continue
        for view in ("original", "reflected"):
            a, b = [chain(poses.get(path.stem, {}).get(view, {}), digit, size)[-2:] for path in paths[1:]]
            progress = (b - (a @ fit[:, :2].T + fit[:, 2])) @ (sign * along / pitch**2)
            if not np.isfinite(progress).all() or min(progress) < 0.10:
                break
        else:
            winners.add(digit)
    return winners.pop() if len(winners) == 1 else None


def review_outlined_strip(paths, images, poses, first):
    size = np.array(images[0].shape[1::-1])
    gray = [cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) for im in images]
    labs = [cv2.cvtColor(im, cv2.COLOR_BGR2LAB) for im in images]
    for i in range(max(1, first), len(paths) - 2):
        bones = [chain(poses.get(paths[i].stem, {}).get("original", {}), d, size) for d in DIGITS]
        tips = np.array([b[-1] for b in bones])
        tips = tips[np.isfinite(tips).all(axis=1)]
        if len(tips) < 3:
            continue
        grid = outlined_face(images[i], tips)
        if grid is None:
            continue
        visible = visible_face_material(images[i], bones, *grid[1:])
        indices = (i, i - 1, i + 1, i + 2)
        gray_window = [gray[j] for j in indices]
        color_window = [labs[j] for j in indices]
        candidates = []
        for row in face_rows(grid):
            fits = list(register_held(gray_window, row, visible))
            if len(fits) != 3:
                continue
            for sign, neighbors in strip_shifts(color_window, fits, row, visible):
                digit = (
                    moving_digit(row, sign, fits[-1], poses, [paths[j] for j in (i - 1, i, i + 2)], size)
                    if neighbors
                    else None
                )
                candidates.append(digit)
        if len(candidates) == 1:
            return dict(
                onset=[int(f.stem) for f in paths[i : i + 2]],
                driver=candidates[0],
                rowReview="registered-outlined-sticker-boundaries",
            )
    return None


def aligned_cells(flows, fits, row, visible, sign):
    """Require adjacent visible cells to accelerate along the proposed strip."""
    _, along, _ = row
    pitch = np.linalg.norm(along)
    direction = sign * along / pitch
    normal = np.array([-direction[1], direction[0]])
    votes = []
    for column in (-1, 0, 1):
        cell = cell_mask(visible.shape, *row, [(column, 0)])
        y, x = np.nonzero(cell & visible)
        if len(x) < 0.20 * np.count_nonzero(cell) or not len(x):
            votes.append(False)
            continue
        pts = np.column_stack([x, y]).astype(float)
        motion = []
        for flow, fit in zip(flows, fits):
            residual = pts + flow[y, x] - (pts @ fit[:, :2].T + fit[:, 2])
            motion.append(
                (
                    np.median(np.sum(residual * direction, axis=1)) / pitch,
                    np.median(abs(np.sum(residual * normal, axis=1))) / pitch,
                )
            )
        (prior, _), (now, across) = motion
        votes.append(now > max(0.055, 1.6 * across, 1.5 * abs(prior) + 0.015))
    return any(a and b for a, b in zip(votes, votes[1:]))


def review_partial_face(paths, images, poses, first, stop=None):
    """Cross-check a photometric boundary match against two-dimensional layer motion."""
    size = np.array(images[0].shape[1::-1])
    gray = [cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) for im in images]
    labs = [cv2.cvtColor(im, cv2.COLOR_BGR2LAB) for im in images]
    for i in range(max(1, first), min(stop or len(paths), len(paths) - 2)):
        bones = [chain(poses.get(paths[i].stem, {}).get("original", {}), digit, size) for digit in DIGITS]
        tips = np.array([bone[-1] for bone in bones])
        tips = tips[np.isfinite(tips).all(axis=1)]
        if len(tips) < 3:
            continue
        center = np.median(tips, axis=0)
        lo = np.maximum(0, (center - 0.18 * size[1]).astype(int))
        hi = np.minimum(size, (center + 0.18 * size[1]).astype(int))
        patch = np.s_[lo[1] : hi[1] : 2, lo[0] : hi[0] : 2]
        if gray[i][patch].size == 0:
            continue
        travel = [
            np.percentile(cv2.absdiff(gray[j][patch], gray[j + 1][patch]), 93) for j in (i - 1, i, i + 1)
        ]
        if travel[1] < max(16, 1.2 * travel[0]) or travel[2] < 20:
            continue
        indices = (i, i - 1, i + 1, i + 2)
        grays = [gray[j] for j in indices]
        colors = [labs[j] for j in indices]
        flows = None
        votes = {}
        for grid in partial_face_grids(images[i], tips):
            visible = visible_face_material(images[i], bones, *grid[1:])
            for side, row in enumerate(face_rows(grid)):
                fits = list(register_held(grays, row, visible, partial=True))
                if len(fits) != 3:
                    continue
                for sign, _ in strip_shifts(colors, fits, row, visible, partial=True):
                    if flows is None:
                        tracker = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST)
                        tracker.setFinestScale(0)
                        flows = [tracker.calc(grays[0], g, None) for g in grays[1:3]]
                    if not aligned_cells(flows, fits[:2], row, visible, sign):
                        continue
                    digit = moving_digit(
                        row, sign, fits[-1], poses, [paths[j] for j in (i - 1, i, i + 2)], size
                    )
                    votes.setdefault((side, sign), []).append((row[0], np.linalg.norm(row[1]), digit))
        winners = []
        for matches in votes.values():
            ends = np.array([m[0] for m in matches])
            if np.linalg.norm(ends - ends.mean(axis=0), axis=1).max() > 0.35 * min(m[1] for m in matches):
                continue
            digits = {m[2] for m in matches if m[2]}
            winners.append(
                next(iter(digits)) if len(digits) == 1 and sum(bool(m[2]) for m in matches) >= 2 else None
            )
        if len(winners) == 1:
            return dict(
                onset=[int(f.stem) for f in paths[i : i + 2]],
                driver=winners[0],
                rowReview="consistent-boundaries-on-partially-visible-face",
            )
    return None
