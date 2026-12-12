"""Recover short pad tracks from visible RGB tissue and independent joint motion."""

import cv2
import numpy as np

from neighbor_joint_tracks import approach_tracks, measure_pair
from pad_track_contact import PHASES, SIZE, model_xy, sample_surface, tip_features


def translation_cost(first, second, region, skin, cap, fraction):
    y, x = np.nonzero(region)
    if len(x) < 8:
        return None
    # Bound work even when a registration spills over the hand.
    stride = max(1, (len(x) + 511) // 512)
    x, y = x[::stride], y[::stride]
    dy, dx = np.mgrid[-8:9, -8:9]
    xx, yy = x + dx.ravel()[:, None], y + dy.ravel()[:, None]
    if xx.min() < 0 or yy.min() < 0 or xx.max() >= first.shape[1] or yy.max() >= first.shape[0]:
        return None
    residual = np.abs(second[yy, xx].astype(np.float32) - first[y, x]).mean(2)
    cost = np.where(skin[yy, xx], np.minimum(residual, cap), cap)
    # Newly occluded pixels change material. Require agreement on the remaining majority.
    count = max(6, int(fraction * len(x)))
    return np.partition(cost, count - 1, axis=1)[:, :count].mean(1).reshape(dx.shape)


def best_shift(cost):
    if cost is None:
        return None
    y, x = np.unravel_index(cost.argmin(), cost.shape)
    if min(x, y) < 1 or max(x, y) > 15:
        return None

    def refine(left, center, right):
        return np.clip(.5 * (left - right) / max(.001, left + right - 2 * center), -.5, .5)

    return np.float32([x - 8 + refine(*cost[y, x-1:x+2]), y - 8 + refine(*cost[y-1:y+2, x])])


def registered_regions(counts):
    masks = [None] * 6
    centers = []
    for phase, votes in zip(PHASES, counts):
        masks[phase] = np.uint8(votes >= 2)
        y, x = np.nonzero(masks[phase])
        if len(x) < 6:
            return None
        centers.append(np.median(np.column_stack((x, y)), axis=0))

    def project(mask, shift, width):
        matrix = np.float32([[1, 0, shift[0]], [0, 1, shift[1]]])
        moved = cv2.warpAffine(mask, matrix, mask.shape[::-1], flags=cv2.INTER_NEAREST)
        return cv2.dilate(moved, np.ones((width, width), np.uint8))

    approach = centers[1] - centers[0]
    for phase in (1, 2):
        ratio = phase / 3
        masks[phase] = project(masks[0], ratio * approach, 5) & project(masks[3], (ratio - 1) * approach, 5)
    masks[5] = project(masks[4], centers[2] - centers[1], 11)
    return [cv2.dilate(m, np.ones((3, 3), np.uint8)).astype(bool) for m in masks]


def textured_shift(first, second, center, source_skin, target_skin):
    y, x = np.ogrid[:first.shape[0], :first.shape[1]]
    cx, cy = np.rint(center)
    disk = (x - cx)**2 + (y - cy)**2 <= 11**2
    dx = cv2.Sobel(first, cv2.CV_32F, 1, 0)
    dy = cv2.Sobel(first, cv2.CV_32F, 0, 1)
    region = disk & source_skin & ((abs(dx) + abs(dy)).max(2) > 12)
    return best_shift(translation_cost(first, second, region, target_skin, 35, .8))


def rgb_path(pads, counts, start, skin, regions, *, pointwise_load=False):
    points = {3: start}
    valid = np.ones(len(start), bool)
    for src, dst in ((3, 2), (2, 1), (1, 0), (3, 4), (4, 5)):
        first, second = pads[src], pads[dst]
        current = points[src]
        if pointwise_load and dst == 5:
            # During loading the distal surface can rotate away. Track each surviving
            # point to the next exposure and back instead of translating the whole pad.
            from review_layer import track

            gray = cv2.cvtColor(first, cv2.COLOR_RGB2GRAY)
            other = cv2.cvtColor(second, cv2.COLOR_RGB2GRAY)
            target, visible = track(gray, other, current)
            valid &= visible
        elif regions is None:
            center = np.median(current, axis=0)
            forward = textured_shift(first, second, center, skin[src], skin[dst])
            if forward is None:
                return None
            reverse = textured_shift(second, first, center + forward, skin[dst], skin[src])
            if reverse is None or np.linalg.norm(forward + reverse) > 2:
                return None
            target = current + (forward - reverse) / 2
        else:
            forward = translation_cost(first, second, regions[src] & skin[src], skin[dst], 32, .75)
            reverse = translation_cost(second, first, regions[dst] & skin[dst], skin[src], 32, .75)
            if forward is None or reverse is None:
                return None
            shift = best_shift((forward + reverse[::-1, ::-1]) / 2)
            if shift is None:
                return None
            target = current + shift
        difference = abs(sample_surface(second, target).astype(float) - sample_surface(first, current)).mean(1)
        valid &= sample_surface(skin[dst].astype(np.uint8), target, cv2.INTER_NEAREST).astype(bool)
        valid &= difference < (17 if regions is not None else 20)
        if dst in (0, 4):
            valid &= sample_surface(counts[PHASES.index(dst)], target, cv2.INTER_NEAREST) >= 2
        if valid.sum() < 6:
            return None
        points[dst] = target
    return [points[i][valid] for i in (0, 3, 4, 5)]


def follows_distal_segment(dip, ends, path, reliable, body, direction):
    """Trace tissue along the visible segment from the measured DIP to the pad."""
    fraction = np.linspace(.05, .95, 14, dtype=np.float32)[:, None]
    lines = [np.float32(joint + fraction * (pad - joint)) for joint, pad in zip(dip, ends)]
    observed = sample_surface(path[-1], lines[0])
    seen = sample_surface(reliable.astype(np.uint8), lines[0], cv2.INTER_NEAREST) > 0
    seen &= np.linalg.norm(observed - lines[1], axis=1) < 1.25
    seen &= (observed - lines[0] - body) @ direction > .55 * np.linalg.norm(ends[1] - ends[0] - body)
    # Require witnesses near both ends and in the interior of the segment.
    return all(region.mean() >= .75 for region in np.array_split(seen, 3))


def joint_witnesses(bank, pads, witnesses, reg, positions):
    frames = [cv2.resize(im, SIZE, interpolation=cv2.INTER_AREA) for im in pads[:4]]
    measured = approach_tracks(frames, reg)
    if measured is None:
        return None
    path, reliable, body = measured
    skin = tip_features(frames[0], preserve_edges=True)[:, :, 0]
    ends = np.array([np.median(model_xy(p), axis=0) for p in positions[:2]])
    travel = ends[1] - ends[0] - body
    length = np.linalg.norm(travel)
    if length <= .9:
        return None
    aligned, separated, extended, paired = [], [], [], []
    direction = travel / length
    for view in witnesses:
        pair = measure_pair(bank, view["reference"], frames[0], skin, path, reliable, reg)
        joints = pair["joints"] if pair else {}
        if "dip" not in joints or "pip" not in joints:
            continue
        dip, pip = [joints[k][[0, -1]] for k in ("dip", "pip")]
        delta = dip[1] - dip[0] - body
        distance = np.linalg.norm(delta)
        near_pad = np.linalg.norm(dip - ends, axis=1) < 1.7 * np.linalg.norm(dip - pip, axis=1)
        flexion = (dip[1] - dip[0]) - (pip[1] - pip[0])
        if (not near_pad.all() or not .4 * length < distance < 1.8 * length
                or delta @ travel <= .7 * distance * length or flexion @ travel <= .25 * length):
            continue
        aligned.append(view["camera"])
        neighbor = joints.get("neighborPip")
        if neighbor is not None:
            relative = delta - (neighbor[-1] - neighbor[0] - body)
            if relative @ travel > .5 * length:
                separated.append(view["camera"])
        if not follows_distal_segment(dip, ends, path, reliable, body, direction):
            continue
        rival = measure_pair(bank, view["rival"], frames[0], skin, path, reliable, reg)
        if rival is None:
            continue
        extension, segment = ends - dip, dip - pip
        ext_length = np.linalg.norm(extension, axis=1)
        seg_length = np.linalg.norm(segment, axis=1)
        if (neighbor is not None and view["camera"] in separated
                and np.linalg.norm(neighbor[-1] - neighbor[0] - body) < .35 * length
                and ((extension * segment).sum(1) > .85 * ext_length * seg_length).all()
                and (ext_length < seg_length).all() and pair["cost"] < 4
                and rival["cost"] > 1.4 * pair["cost"]):
            extended.append(view["camera"])
        other = pair["neighborDip"]
        swapped = rival["joints"].get("dip")
        if other is not None and swapped is not None:
            resting = max(abs((q[-1] - q[0] - body) @ direction) for q in (other, swapped))
            if (resting < .4 * length and np.linalg.norm(delta - travel) < .5 * length
                    and (np.linalg.norm(other[[0, -1]] - ends, axis=1) > 1.5 * ext_length).all()):
                paired.append(view["camera"])
    if len(aligned) >= 2 and separated:
        return dict(jointViews=aligned, separatedViews=separated, extendedFingerViews=extended,
                    pairedDistalViews=paired)
    return None


def seated_pad_path(pads, counts, start, skin):
    """Track seated tissue through approach and loading, checking every adjacent exposure."""
    from review_layer import track

    gray = [cv2.cvtColor(im, cv2.COLOR_RGB2GRAY) for im in pads[:6]]
    points = {3: start}
    valid = sample_surface(skin[3].astype(np.uint8), start, cv2.INTER_NEAREST) > 0
    for a, b in ((3, 2), (2, 1), (1, 0), (3, 4), (4, 5)):
        src = points[a]
        dst, seen = track(gray[a], gray[b], src)
        valid &= seen & (sample_surface(skin[b].astype(np.uint8), dst, cv2.INTER_NEAREST) > 0)
        valid &= abs(sample_surface(pads[b], dst).astype(float) - sample_surface(pads[a], src)).mean(1) < 17
        if b in PHASES:
            valid &= sample_surface(counts[PHASES.index(b)], dst, cv2.INTER_NEAREST) >= 2
        if valid.sum() < 6:
            return None
        points[b] = dst
    return [points[i][valid] for i in (0, 3, 4, 5)]


def native_pad_texture(before, after, start, end, body):
    """Check attached skin immediately around a flat pad in both temporal directions."""
    from finger_surfaces import native_tissue_motion
    from pad_track_contact import sticker_material
    from review_layer import track

    if before.shape != after.shape or len(start) < 6 or len(start) != len(end):
        return None
    images = (before, after)
    size = np.array(before.shape[1::-1])
    scale = size / SIZE
    # Keep this local even on large crops. Each expansion step stays inside eroded
    # skin, so a disconnected patch on the far side of a sticker cannot vote.
    kernel = np.ones((3, 3), np.uint8)
    interior = [cv2.erode(np.uint8((tip_features(im, preserve_edges=True)[:, :, 0] > .45)
                                   & (sticker_material(im) == 0)), kernel) for im in images]
    gray = [cv2.cvtColor(im, cv2.COLOR_RGB2GRAY) for im in images]
    centers = [(np.asarray(xy) + .5) * scale - .5 for xy in (start, end)]
    if any(np.any((xy < 0) | (xy > size - 1)) for xy in centers):
        return None
    gains = []
    for a, b, shift in ((0, 1, body), (1, 0, -np.asarray(body))):
        region = np.zeros_like(interior[a])
        x, y = np.rint(centers[a]).astype(int).T
        region[y, x] = interior[a][y, x]
        for _ in range(min(8, max(1, round(2 * scale.min())))):
            region = cv2.dilate(region, kernel) & interior[a]
        y, x = np.nonzero(region)
        if len(x) < 12:
            return None
        stride = max(1, (len(x) + 511) // 512)
        src = np.float32(np.column_stack((x[::stride], y[::stride])))
        dst, seen = track(gray[a], gray[b], src)
        seen &= sample_surface(interior[b], dst, cv2.INTER_NEAREST) > 0
        observed = dst - src
        expected = np.median(centers[b] - centers[a], axis=0)
        error = np.linalg.norm(observed - expected, axis=1)
        agrees = seen & (error < .65 * scale.min()) & (error < .5 * np.linalg.norm(observed - shift, axis=1))
        if agrees.sum() < max(12, .5 * seen.sum(), .25 * len(src)):
            return None
        proof = native_tissue_motion(images[a], images[b], shift,
                                     (src[agrees] + .5) / scale - .5, (dst[agrees] + .5) / scale - .5)
        if proof is None:
            return None
        gains.append(dict(proof, tracked=int(agrees.sum()), visible=int(seen.sum())))
    return dict(direction="bidirectional-pad-texture", medianRgbGain=min(g["medianRgbGain"] for g in gains),
                forward=gains[0], backward=gains[1])


def recover_pad(bank, pads, counts, start, witnesses, reg, *, track_seated=False):
    regions = registered_regions(counts)
    if regions is None:
        return None
    skin = [tip_features(im, preserve_edges=True)[:, :, 0] > .42 for im in pads[:6]]
    for method, masks, pointwise in (
        ("registered-area", regions, False),
        ("visible-texture", None, False),
        ("registered-area-pointwise-load", regions, True),
    ):
        positions = rgb_path(pads, counts, start, skin, masks, pointwise_load=pointwise)
        if positions is not None:
            evidence = joint_witnesses(bank, pads, witnesses, reg, positions)
            if evidence:
                return positions, dict(method=method, samples=len(positions[0]), **evidence)
    if not track_seated:
        return None
    positions = seated_pad_path(pads, counts, start, skin)
    if positions is not None:
        return positions, dict(method="seated-tissue-track", samples=len(positions[0]))
    return None
