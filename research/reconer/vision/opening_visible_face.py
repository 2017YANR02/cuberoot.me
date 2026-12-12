"""Locate a visible 3x3 face from internal seams and aligned sticker outlines."""

from itertools import chain, islice

import cv2
import numpy as np


def junctions(image, center):
    lab = cv2.cvtColor(cv2.GaussianBlur(image, (3, 3), 0), cv2.COLOR_BGR2LAB)
    gray = lab[:, :, 0]
    low = cv2.morphologyEx(
        gray, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))
    )
    ys, xs = np.where((low == cv2.dilate(low, np.ones((7, 7), np.uint8))) & (low >= 5))
    good = np.linalg.norm(np.stack([xs, ys], axis=1) - center, axis=1) < 0.51 * gray.shape[0]
    pts = []
    for j in np.argsort(low[ys, xs] * (-1.0)):
        if not good[j]:
            continue
        pt = np.array([xs[j], ys[j]])
        if all(np.linalg.norm(pt - q) > 6 for q in pts):
            pts.append(pt)
        if len(pts) == 110:
            break
    return np.array(pts), lab


def hypotheses(pts, h):
    if len(pts) < 4:
        return
    dif = pts[None, :, :] - pts[:, None, :]
    ds = np.linalg.norm(dif, axis=2)
    for i, o in enumerate(pts):
        neigh = np.flatnonzero((ds[i] > 0.049 * h) & (ds[i] < 0.16 * h))
        for k, j in enumerate(neigh):
            for l in neigh[k + 1 :]:
                u, v = dif[i, j], dif[i, l]
                a, b = ds[i, j], ds[i, l]
                if not 0.66 < a / b < 1.52 or abs(u @ v) > 0.38 * a * b:
                    continue
                guess = o + u + v
                delta = pts - guess
                d2 = np.sum(delta * delta, axis=1)
                m = int(d2.argmin())
                if i != min(i, j, l, m) or d2[m] > (min(a, b) * 0.29) ** 2:
                    continue
                # Order columns left to right, rows top to bottom.
                corners = np.array([o, pts[j], pts[l], pts[m]])
                u = (pts[j] - o + pts[m] - pts[l]) * 0.5
                v = (pts[l] - o + pts[m] - pts[j]) * 0.5
                if abs(u[0]) / a < abs(v[0]) / b:
                    u, v = v, u
                if u[0] < 0:
                    u = -u
                if v[1] < 0:
                    v = -v
                yield corners.mean(0), u, v


def sticker_outlines(im, center):
    lab = cv2.cvtColor(cv2.GaussianBlur(im, (3, 3), 0), cv2.COLOR_BGR2LAB)
    edges = np.maximum.reduce([cv2.Canny(c, 14, 35) for c in cv2.split(lab)])
    for radius in [1, 2]:
        size = radius * 2 + 1
        edges2 = cv2.dilate(edges, np.ones((size, size), np.uint8))
        cs, _ = cv2.findContours(255 - edges2, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
        for contour in cs:
            if not 75 < cv2.contourArea(contour) < 4000:
                continue
            (x, y), (w, h), angle = cv2.minAreaRect(contour)
            if min(w, h) < 8 or max(w, h) > min(w, h) * 2.7 or cv2.contourArea(contour) < 0.69 * w * h:
                continue
            if np.linalg.norm(center - [x, y]) > 0.44 * im.shape[0]:
                continue
            yield x, y, w, h, angle


def outline_seeds(im, center):
    for x, y, w, h, ang in sticker_outlines(im, center):
        if np.linalg.norm(center - [x, y]) > 0.44 * im.shape[0] or min(w, h) < 0.045 * im.shape[0]:
            continue
        angle = np.deg2rad(ang)
        u = np.array([np.cos(angle), np.sin(angle)]) * w
        v = np.array([-np.sin(angle), np.cos(angle)]) * h
        if abs(u[0]) / w < abs(v[0]) / h:
            u, v = v, u
        if u[0] < 0:
            u = -u
        if v[1] < 0:
            v = -v
        # The outlined sticker interior excludes its bevel and the gap.
        for k in (1.12, 1.24):
            for j in (1.12, 1.24):
                a = u * k
                b = v * j
                for ix in (-1, 0, 1):
                    for iy in (-1, 0, 1):
                        yield np.array([x, y]) + ix * a + iy * b, a, b


def face_grids(im, center):
    if im.shape[0] > 320:
        scale = 320 / im.shape[0]
        small = cv2.resize(im, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
        return [
            (score, o / scale, u / scale, v / scale)
            for score, o, u, v in face_grids(small, center * scale)
        ]
    pts, lab = junctions(im, center)
    shifted = (
        (o + x * u + y * v, u, v)
        for o, u, v in hypotheses(pts, im.shape[0])
        for x, y in ((0, 0), (1, 0), (0, 1), (-1, 0), (0, -1))
    )
    proposals = chain(shifted, outline_seeds(im, center))
    ranked = []
    while batch := list(islice(proposals, 256)):
        ranked.extend(_score_grids(lab, batch))
        ranked.sort(key=lambda row: -row[0])
        del ranked[32:]
    return [row for row in ranked if row[0] >= 0.72 * ranked[0][0]]


def _score_grids(lab, cand):
    """Reward internal seams, dark intersections, and uniform sticker interiors."""
    out = []
    arr = np.array(cand)
    o, u, v = arr[:, 0], arr[:, 1], arr[:, 2]

    def sample(x, y):
        xy = (
            (o[:, None, :] + x[None, :, None] * u[:, None, :] + y[None, :, None] * v[:, None, :])
            .round()
            .astype(int)
        )
        return lab[
            np.clip(xy[:, :, 1], 0, lab.shape[0] - 1), np.clip(xy[:, :, 0], 0, lab.shape[1] - 1)
        ].astype(float)

    xx, yy = np.meshgrid(np.arange(-1.0, 2), np.arange(-1.0, 2))
    x = xx.ravel()
    y = yy.ravel()
    val = np.stack([sample(x + dx, y + dy) for dx in (-0.24, 0, 0.24) for dy in (-0.24, 0, 0.24)], axis=2)
    colors = np.median(val, axis=2)
    noise = np.mean(np.linalg.norm(val - colors[:, :, None], axis=3), axis=2)
    # Distinct materials on both sides of a seam, and color consistency along
    # each side all the way to that seam, including matching very similar cells.
    acc = []
    sep = []
    for axis in (0, 1):
        indices = np.flatnonzero(x < 1 if axis == 0 else y < 1)
        adj = indices + (1 if axis == 0 else 3)
        c1, c2 = colors[:, indices], colors[:, adj]
        contrast = np.linalg.norm(c1 - c2, axis=2)
        dist = 0
        for s in (-0.20, 0, 0.20):
            for side, ref in [(0.35, c1), (0.65, c2)]:
                obs = sample(
                    x[indices] + (side if not axis else s), y[indices] + (s if not axis else side)
                )
                dist += np.linalg.norm(obs - ref, axis=2) / 6
        ok = (contrast > 17) & (dist < 0.45 * contrast) & (dist < 22)
        sep.append(ok.sum(axis=1))
        acc.append((np.clip(contrast, 0, 80) * ok / (1 + dist / 14)).sum(axis=1))
    score = np.minimum(acc[0], acc[1]) + 0.45 * (acc[0] + acc[1]) - noise.mean(axis=1)
    good = (np.min(sep, axis=0) >= 1) & ((noise < 12).sum(axis=1) >= 5)
    sx = np.array([-0.5, 0.5, -0.5, 0.5])
    sy = np.array([-0.5, -0.5, 0.5, 0.5])
    core = np.min(
        [sample(sx + dx, sy + dy)[:, :, 0] for dx in (-0.12, 0, 0.12) for dy in (-0.12, 0, 0.12)], axis=0
    )
    surround = np.percentile(
        [sample(sx + dx, sy + dy)[:, :, 0] for dx in (-0.28, 0.28) for dy in (-0.28, 0.28)], 25, axis=0
    )
    junction = np.maximum(surround - core, 0)
    score += np.sort(np.minimum(junction, 65), axis=1)[:, :3].mean(axis=1) * 3.2
    extent = 1.5 * (np.abs(u) + np.abs(v))
    good &= ((o - extent >= 0) & (o + extent < np.array(lab.shape[1::-1]) - 1)).all(axis=1)
    good &= score >= 120
    if not good.any():
        return []
    for j in np.argsort(-score):
        if len(out) >= 32:
            break
        if not good[j]:
            continue
        out.append((float(score[j]), *cand[j]))
    return out


def face_rows(grid):
    _, center, across, down = grid
    for along, inward in ((across, down), (down, across)):
        for sign in (-1, 1):
            normal = inward * sign
            yield center - normal, along, normal


def cell_mask(shape, middle, along, inward, cells):
    mask = np.zeros(shape, np.uint8)
    for column, level in cells:
        point = middle + column * along + level * inward
        corners = [
            point + x * along + y * inward
            for x, y in ((-0.50, -0.50), (0.50, -0.50), (0.50, 0.50), (-0.50, 0.50))
        ]
        cv2.fillConvexPoly(mask, np.rint(corners).astype(np.int32), 255)
    return mask


def matched_face(row, grids):
    centers = np.array([r.center for r in row])
    for grid in grids:
        for middle, along, inward in face_rows(grid):
            basis = np.column_stack([along, inward])
            coords = np.linalg.solve(basis, (centers - middle).T).T
            if np.max(abs(coords - [[-1, 0], [0, 0], [1, 0]])) < 0.48:
                return middle, along, inward
    return None


def layer_evidence(gray, images, geometry, visible=None):
    """Track each outside row against the six other cells in the same plane."""
    _, center, across, down = geometry
    points, tags = [], []
    cells = [(x, y) for y in (-1, 0, 1) for x in (-1, 0, 1)]
    for tag, (x, y) in enumerate(cells):
        mask = cell_mask(gray[0].shape, center, across, down, [(x, y)])
        if visible is not None:
            mask &= visible
        corners = cv2.goodFeaturesToTrack(gray[0], 18, 0.007, 2.5, mask=mask)
        if corners is not None:
            points.extend(corners[:, 0])
            tags.extend([tag] * len(corners))
    if len(points) < 12:
        return
    src = np.float32(points)
    tags = np.array(tags)
    tracks = []
    for other in gray[1:]:
        options = dict(winSize=(13, 13), maxLevel=3)
        dst, seen, _ = cv2.calcOpticalFlowPyrLK(gray[0], other, src, None, **options)
        back, returned, _ = cv2.calcOpticalFlowPyrLK(other, gray[0], dst, None, **options)
        good = (seen & returned).ravel().astype(bool) & (np.linalg.norm(back - src, axis=1) < 1.2)
        tracks.append((dst, good))
    for order, (middle, along, inward) in enumerate(face_rows(geometry)):
        outer = [[6, 7, 8], [0, 1, 2], [2, 5, 8], [0, 3, 6]][order]
        projected = []
        appearance = []
        fits = []
        pitch = np.linalg.norm(along)
        for (dst, good), image in zip(tracks, images[1:]):
            held = good & ~np.isin(tags, outer)
            if held.sum() < 6:
                break
            fit, inliers = cv2.estimateAffinePartial2D(
                src[held], dst[held], ransacReprojThreshold=max(0.8, 0.045 * pitch)
            )
            if fit is None or inliers.sum() < 5 or inliers.mean() < 0.60:
                break
            inliers = inliers.ravel().astype(bool)
            if len(set(tags[held][inliers])) < 3:
                break
            local = (dst - (src @ fit[:, :2].T + fit[:, 2])) @ along / pitch**2
            projected.append(
                [
                    np.median(local[good & (tags == tag)])
                    if (good & (tags == tag)).sum() >= 2
                    else np.nan
                    for tag in outer
                ]
            )
            # Verify that material at each of the two moving cells really leaves
            # its held-body position even if the next optical track is occluded.
            offsets = np.linspace(-0.39, 0.39, 7)
            x, y = np.meshgrid(offsets, offsets)
            patch = (
                middle
                + np.array([-1, 0, 1])[:, None, None] * along
                + x.ravel()[None, :, None] * along
                + y.ravel()[None, :, None] * inward
            )

            def at(img, xy):
                xy = xy.astype(np.float32)
                return cv2.remap(img, xy[:, :, 0], xy[:, :, 1], cv2.INTER_LINEAR).astype(float)

            change = np.linalg.norm(
                at(image, patch @ fit[:, :2].T + fit[:, 2]) - at(images[0], patch), axis=2
            )
            material = np.ones(change.shape, bool) if visible is None else at(visible, patch) > 250
            appearance.append(
                [
                    np.percentile(values[keep], 75) if keep.sum() >= 12 else np.nan
                    for values, keep in zip(change, material)
                ]
            )
            fits.append(fit)
        if len(fits) != 3:
            continue
        prior, first, following = np.array(projected)
        background, initial, later = np.array(appearance)
        for sign in (-1, 1):
            motion = sign * first
            next_motion = sign * following
            quiet = (abs(prior) < 0.075) & (motion > abs(prior) + 0.015)
            grows = next_motion >= np.maximum(0.12, 1.5 * motion)
            replaces = (
                (motion > 0.24) & (later > np.maximum(23, 1.20 * initial)) & (initial > background + 5)
            )
            agree = quiet & (motion > 0.026) & (grows | replaces)
            if (agree[:-1] & agree[1:]).any():
                yield (
                    middle + sign * along,
                    pitch,
                    sign * along / pitch,
                    fits[-1],
                    float(np.median(motion[agree])),
                )


def anchored_cells(regions, geometry):
    middle, along, inward = geometry
    points = np.array([r.center for r in regions])
    plane = np.linalg.solve(np.column_stack([along, inward]), (points - middle).T).T
    hits = {}
    for patch, xy in zip(regions, plane):
        column, row = np.rint(xy).astype(int)
        error = np.linalg.norm(xy - [column, row])
        if column in (-1, 0, 1) and row in (1, 2) and error < 0.48:
            cell = (column, row)
            if cell not in hits or error < hits[cell][0]:
                hits[cell] = (error, patch)
    return hits


def pale_seam_opens(gray, labs, geometry, visible=None):
    """Look for a widening internal gap across two adjacent pale stickers."""
    middle, along, inward = geometry
    along_samples = np.linspace(-0.39, 0.39, 15)
    across_samples = np.linspace(-0.32, 0.32, 25)
    grid = (
        middle
        + np.arange(-1, 2)[:, None, None, None] * along
        + along_samples[None, :, None, None] * along
        + (0.5 + across_samples[None, None, :, None]) * inward
    )

    def profile(image, fit):
        xy = (grid @ fit[:, :2].T + fit[:, 2]).reshape(45, 25, 2).astype(np.float32)
        if (xy < 0).any() or (xy >= np.array(image.shape[1::-1]) - 1).any():
            return None
        strip = (
            cv2.remap(image, xy[:, :, 0], xy[:, :, 1], cv2.INTER_LINEAR)
            .astype(float)
            .reshape(3, 15, 25, 3)
        )
        left = np.median(strip[:, :, :5], axis=2)
        right = np.median(strip[:, :, -5:], axis=2)
        base = np.minimum(left[:, :, 0], right[:, :, 0])
        gap = np.maximum(base - strip[:, :, 5:-5, 0].min(axis=2), 0).mean(axis=1)
        return gap, np.median(base, axis=1), np.median(np.linalg.norm(left - right, axis=2), axis=1)

    ref = profile(labs[0], np.eye(2, 3))
    if ref is None:
        return False
    rest, light, contrast = ref
    pale = (light > 115) & (contrast < 20)
    if not (pale[:-1] & pale[1:]).any():
        return False
    held = [(x, y) for x in (-1, 0, 1) for y in (1, 2)]
    changes = []
    pose = np.eye(3)
    reference = gray[0]
    for index, (other, lab) in enumerate(zip(gray[1:], labs[1:])):
        origin = pose[:2, :2] @ middle + pose[:2, 2]
        u = pose[:2, :2] @ along
        v = pose[:2, :2] @ inward
        mask = cell_mask(reference.shape, origin, u, v, held)
        if visible is not None:
            mask &= cv2.warpAffine(visible, pose[:2], reference.shape[::-1], flags=cv2.INTER_NEAREST)
        pts = cv2.goodFeaturesToTrack(reference, 80, 0.008, 3, mask=mask)
        if pts is None or len(pts) < 6:
            return False
        src = pts[:, 0]
        tags = np.rint(np.linalg.solve(np.column_stack([u, v]), (src - origin).T).T).astype(int)
        opts = dict(winSize=(13, 13), maxLevel=3)
        dst, seen, _ = cv2.calcOpticalFlowPyrLK(reference, other, src, None, **opts)
        back, found, _ = cv2.calcOpticalFlowPyrLK(other, reference, dst, None, **opts)
        good = (seen & found).ravel().astype(bool) & (np.linalg.norm(back - src, axis=1) < 1.5)
        if good.sum() < 6:
            return False
        step, inliers = cv2.estimateAffinePartial2D(src[good], dst[good], ransacReprojThreshold=1.5)
        if step is None or inliers.sum() < 5 or inliers.mean() < 0.50:
            return False
        if len(np.unique(tags[good][inliers.ravel().astype(bool)], axis=0)) < 3:
            return False
        fit = step @ pose
        if index > 0:
            pose = np.vstack([fit, [0, 0, 1]])
            reference = other
        other_profile = profile(lab, fit)
        if other_profile is None:
            return False
        changes.append(other_profile[0] - rest)
    previous, first, following, settled = changes
    grow = (
        pale & (first > 12) & (following > np.maximum(first + 6, 1.3 * first)) & (settled > 0.5 * first)
    )
    # The gap can already be visible at one end. Date its spread by the
    # neighboring section that was quiet before both open together.
    newly_open = first > abs(previous) + 3
    return bool((grow[:-1] & grow[1:] & (newly_open[:-1] | newly_open[1:])).any())


def visible_face_material(image, bones, origin, across, down):
    size = np.array(image.shape[1::-1])
    ycc = cv2.cvtColor(cv2.GaussianBlur(image, (3, 3), 0), cv2.COLOR_BGR2YCrCb)
    # Sample along observed hand bones outside the projected face; flood only
    # color components attached to those external portions of the hands.
    skeleton = np.asarray(bones)
    skeleton = np.concatenate(
        [skeleton.reshape(-1, 2), ((skeleton[:, :-1] + skeleton[:, 1:]) * 0.5).reshape(-1, 2)]
    )
    skeleton = skeleton[np.isfinite(skeleton).all(axis=1)]
    xy = np.rint(skeleton).astype(int)
    xy = xy[((xy >= 2) & (xy < size - 2)).all(axis=1)]
    ext = np.linalg.solve(np.column_stack([across, down]), (xy - origin).T).T
    xy = xy[(abs(ext) > 1.55).any(axis=1)]
    skin = np.zeros(image.shape[:2], np.uint8)
    seeds = []
    for x, y in xy:
        pix = np.median(ycc[y - 1 : y + 2, x - 1 : x + 2].reshape(-1, 3), axis=0)
        if not (130 <= pix[1] <= 190 and 82 <= pix[2] <= 145):
            continue
        tol = np.array([48, 11, 11])
        skin |= cv2.inRange(ycc, np.maximum(pix - tol, 0), np.minimum(pix + tol, 255))
        seeds.append((x, y))
    b, g, r = cv2.split(image.astype(np.int16))
    skin[
        (r - g < 6) | (r - b < 6) | (ycc[:, :, 1] < 132) | ((ycc[:, :, 0] > 175) & (ycc[:, :, 1] < 141))
    ] = 0
    if not seeds:
        return np.ones(skin.shape, np.uint8) * 255
    skin = cv2.morphologyEx(skin, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    _, labels = cv2.connectedComponents(skin)
    active = {labels[y, x] for x, y in seeds} - {0}
    occluded = np.isin(labels, list(active)).astype(np.uint8) * 255
    return 255 - cv2.dilate(occluded, np.ones((3, 3), np.uint8))


def partial_face_grids(image, tips):
    """Fit a face near the hands when only one whole sticker outline survives."""
    h, w = image.shape[:2]
    center = np.median(tips, axis=0)
    outlines = [
        r
        for r in sticker_outlines(image, center)
        if min(r[2:4]) > 0.055 * h
        and max(r[2:4]) < 1.5 * min(r[2:4])
        and np.linalg.norm(center - r[:2]) < 0.20 * h
    ]
    if not outlines:
        return []
    hue, sat, val = cv2.split(cv2.cvtColor(image, cv2.COLOR_BGR2HSV))
    yy, xx = np.ogrid[:h, :w]
    material = (
        (sat > 95)
        & (val > 75)
        & ((hue > 17) | (hue < 4))
        & (abs(xx - center[0]) < 0.25 * h)
        & (abs(yy - center[1]) < 0.25 * h)
    )
    clean = cv2.morphologyEx(material.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    y, x = np.nonzero(clean)
    if len(x) < 0.004 * h * h:
        return []
    low, high = np.percentile(np.column_stack([x, y]), [1, 99], axis=0)
    face_center = (low + high) / 2
    lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
    candidates = []
    for x, y, width, height, angle in outlines:
        theta = np.deg2rad((angle + 45) % 90 - 45)
        # The bevel and a partially covered edge bias the angle of a single
        # rectangle. Score nearby poses against the seams in both directions.
        for tilt in np.unique([theta, theta * 0.5, theta * 0.25, 0, -0.065, 0.065]):
            for k in (1.12, 1.19, 1.25, 1.31, 1.38):
                pitch = max(width, height) * k
                if np.min(high - low) < 1.9 * pitch or np.max(high - low) > 3.8 * pitch:
                    continue
                u = pitch * np.array([np.cos(tilt), np.sin(tilt)])
                v = np.array([-u[1], u[0]])
                delta = np.rint(np.linalg.solve(np.column_stack([u, v]), face_center - [x, y])).astype(int)
                if abs(delta).max() > 1:
                    continue
                o = np.array([x, y]) + delta[0] * u + delta[1] * v
                if np.linalg.norm(o - face_center) > 0.55 * pitch:
                    continue
                for dx, dy in ((0, 0), (0.06, 0), (-0.06, 0), (0, 0.06), (0, -0.06)):
                    candidates.append((o + dx * u + dy * v, u, v))
    ranked = sorted(
        (g for i in range(0, len(candidates), 128) for g in _score_grids(lab, candidates[i : i + 128])),
        key=lambda g: -g[0],
    )
    distinct = []
    for g in ranked:
        if g[0] < 180 or g[0] < 0.65 * ranked[0][0]:
            break
        if all(np.linalg.norm(np.asarray(g[1:]) - r[1:]) > 1.25 for r in distinct):
            distinct.append(g)
        if len(distinct) == 8:
            break
    return distinct
