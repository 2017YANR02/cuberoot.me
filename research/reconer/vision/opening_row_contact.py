"""Check a missed native-resolution turn using the material at a visible pad."""
import cv2
import numpy as np

from opening_outlined_strip import review_outlined_strip, review_partial_face
from opening_distal_drive import contact_materials, contacting_digit, review_distal_drive
from opening_visible_face import anchored_cells, cell_mask, face_grids, face_rows, layer_evidence, matched_face, pale_seam_opens, visible_face_material
from opening_native_slip import native_frames
from opening_pickup import materials
from opening_precontact import DIGITS, chain, native_proposals
from opening_sticker_exchange import closest, sticker_regions


def face_colors(image):
    hue, sat, val = cv2.split(cv2.cvtColor(image, cv2.COLOR_BGR2HSV))
    colors = np.zeros_like(hue)
    for color, band in enumerate(((hue < 8) | (hue > 162), (hue >= 20) & (hue < 41),
                                  (hue >= 41) & (hue < 92), (hue >= 92) & (hue < 142)), 1):
        colors[band & (sat > 64) & (val > 43)] = color
    return colors


def matching_rows(regions):
    for mid in regions:
        peers = [r for r in regions if r.color == mid.color and r is not mid and .45 < r.area/mid.area < 2.2]
        for left in peers:
            step = mid.center-left.center
            pitch = np.linalg.norm(step)
            if left.area < 36 or not 1.02*np.sqrt(mid.area) < pitch < 2.4*np.sqrt(mid.area):
                continue
            for right in peers:
                if right.center[0] > left.center[0] and np.linalg.norm(right.center-mid.center-step) < .24*pitch:
                    yield left, mid, right


def held_transforms(gray, following, anchors, pitch, axis, normal, face_mask=None):
    mask = np.zeros(gray.shape, np.uint8)
    for patch in anchors:
        cv2.circle(mask, tuple(patch.center.round().astype(int)), max(3, int(.62*np.sqrt(patch.area))), 255, -1)
    if face_mask is not None:
        mask &= face_mask
    points = cv2.goodFeaturesToTrack(gray, 95, .008, max(2, .08*pitch), mask=mask)
    if points is None or len(points) < 6:
        return []
    src = points[:, 0]
    transforms = []
    for other in following:
        options = dict(winSize=(19, 19), maxLevel=3)
        dest, found, _ = cv2.calcOpticalFlowPyrLK(gray, other, points, None, **options)
        back, seen, _ = cv2.calcOpticalFlowPyrLK(other, gray, dest, None, **options)
        good = (found & seen).ravel().astype(bool) & (np.linalg.norm(back[:, 0]-src, axis=1) < .05*pitch+.4)
        if good.sum() < 6:
            return []
        fit, inliers = cv2.estimateAffinePartial2D(src[good], dest[good, 0], ransacReprojThreshold=max(1., .065*pitch))
        if fit is None or inliers.mean() < .5 or inliers.sum() < 4:
            return []
        used = src[good][inliers.ravel().astype(bool)]
        if np.ptp(used@axis) < .5*pitch or np.ptp(used@normal) < .45*pitch:
            return []
        transforms.append(fit)
    return transforms


def row_endpoints(images):
    """Where a row starts sliding, with its far end admitting another color."""
    colors = [face_colors(im) for im in images]
    layout = colors[0].copy()
    value = cv2.cvtColor(images[0], cv2.COLOR_BGR2HSV)[:, :, 2]
    layout[value < .92*cv2.GaussianBlur(value, (0, 0), 5)] = 0
    size = np.array(layout.shape[::-1])
    regions = sticker_regions(layout, (size*.5, max(size)*.13))
    gray = [cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) for im in images]
    along = np.repeat(np.linspace(-1.24, 1.24, 27), 3)
    across = np.tile([-.2, 0., .2], 27)
    for left, mid, right in matching_rows(regions):
        step = (right.center-left.center)/2
        pitch = np.linalg.norm(step)
        perp = np.array([-step[1], step[0]])
        axis, normal = step/pitch, perp/pitch
        grid = mid.center + along[:, None]*step + across[:, None]*perp
        for side in (1, -1):
            anchors = [r for r in regions if r.color != mid.color and .12 < r.area/mid.area < 2.5
                       and .45*pitch < (r.center-mid.center)@normal*side < 2.8*pitch
                       and abs((r.center-mid.center)@axis) < 1.85*pitch]
            if len(anchors) < 2:
                continue
            fits = held_transforms(gray[0], gray[1:], anchors, pitch, axis, normal)
            samples = []
            for mat, field in zip(fits, colors[1:]):
                xy = np.rint(grid@mat[:, :2].T+mat[:, 2]).astype(int)
                if (xy < 0).any() or (xy >= size).any():
                    break
                samples.append(field[xy[:, 1], xy[:, 0]])
            if len(samples) != 5:
                continue
            prior, now, first, later, settled = samples
            if min((prior == mid.color).mean(), (now == mid.color).mean()) < .72:
                continue
            counts = np.bincount(later, minlength=5)
            counts[[0, mid.color]] = 0
            replacement = counts.argmax()
            if (replacement == 0 or (later == replacement).mean() < .65 or
                    (settled == replacement).mean() < .65 or (later == mid.color).mean() > .2):
                continue
            remaining = first == mid.color
            if not .15 < remaining.mean() < .65:
                continue
            drift = along[remaining].mean()-along[~remaining].mean()
            if abs(drift) >= .7:
                end = left if drift < 0 else right
                yield fits[1]@np.r_[end.center, 1], pitch


def small_row_departs(fields, tip, size):
    """Follow a small colored patch and its white neighbor through an opening seam."""
    tables = [sticker_regions(field, (tip, .047*size[1])) for field in fields]
    u, v = np.meshgrid(np.linspace(.35, 2.4, 15), np.linspace(.4, 2.5, 16), indexing='ij')
    for anchor in tables[1]:
        pitch = np.sqrt(anchor.area)
        if anchor.color not in (1, 3, 4, 5) or not 5 <= pitch <= .045*size[1] or np.linalg.norm(anchor.center-tip) > 2.4*pitch:
            continue
        for held in tables[1]:
            delta = anchor.center-held.center
            gap = np.linalg.norm(delta)
            if held.color != 6 or not .42 < held.area/anchor.area < 2.4 or not .9*pitch < gap < 2.8*pitch:
                continue
            samples, distances = [], []
            for field, table in zip(fields, tables):
                a, b = closest(anchor, table, 2*pitch), closest(held, table, 2*pitch)
                if a is None or b is None:
                    break
                offset = a.center-b.center
                dist = np.linalg.norm(offset)
                if not .7*gap < dist < 1.65*gap or offset@delta < .78*dist*gap:
                    break
                n = offset/dist
                tangent = np.array([-n[1], n[0]])
                xy = np.rint(a.center + pitch*(u.ravel()[:, None]*n +
                             np.array([-1, 1])[:, None, None]*v.ravel()[:, None]*tangent)).astype(int)
                if (xy < 0).any() or (xy >= size).any():
                    break
                distances.append(dist)
                samples.append(field[xy[:, :, 1], xy[:, :, 0]])
            if len(samples) != 4 or not .8 < distances[0]/gap < 1.2 or min(distances[2:]) <= 1.22*gap:
                continue
            samples = np.array(samples)
            for color in {1, 3, 4, 5}-{anchor.color}:
                counts = (samples == color).sum(axis=2)
                if counts[:2].max() > 1:
                    continue
                # New material appears at one end, grows, then reaches the other
                # flank while part of the original colored surface stays visible.
                for side in (0, 1):
                    if (counts[2, side] >= 6 and counts[3, side] >= 1.4*counts[2, side]
                            and counts[3, 1-side] >= 12 and
                            ((samples[2:, side] == anchor.color).sum(axis=1) >= 6).all()):
                        return True
    return False


def review_missing_row(obs, result, source, roi):
    if result != {'onset': None, 'driver': None} or obs.get('corner_start') or obs.get('measured'):
        return result
    prefix = obs.get('prefix_paths', [])
    paths = [*prefix, *obs['rgb_paths']]
    if len(prefix) < 2 or len(paths) > 40 or any(int(b.stem) != int(a.stem)+1 for a, b in zip(paths, paths[1:])):
        return result
    images = native_frames(source, roi, paths)
    if not images:
        return result
    poses = native_proposals(paths)
    if not poses:
        return result
    fields = [materials(im, for_layout=True) for im in images]
    size = np.array(images[0].shape[1::-1])
    for i in range(len(prefix), len(paths)-2):
        onset = [int(f.stem) for f in paths[i:i+2]]
        if i+3 < len(paths):
            for end, pitch in row_endpoints(images[i - 2 : i + 4]):
                digit = contacting_digit(end, pitch, poses, paths[i - 1 : i + 1], size)
                if digit:
                    return dict(onset=onset, driver=digit, rowReview="registered-row-and-distal-contact")
        views = poses.get(paths[i].stem, {})
        for digit in DIGITS:
            tip, mirror = [chain(views.get(view, {}), digit, size)[-1] for view in ("original", "reflected")]
            if np.isfinite([tip, mirror]).all() and np.linalg.norm(tip - mirror) < 0.03 * size[1]:
                if small_row_departs(fields[i - 1 : i + 3], tip, size):
                    return dict(onset=onset, driver=None, rowReview="separating-patches-and-new-material")
    contact_fields = [contact_materials(im) for im in images]
    found = review_distal_drive(paths, contact_fields, poses, len(prefix)) or review_multicolor_row(
        paths, contact_fields, images, poses, len(prefix)
    )
    if found:
        if found.get("rowReview") == "neighboring-cells-on-visible-face" and found["driver"] is None:
            idx = next(i for i, path in enumerate(paths) if int(path.stem) == found["onset"][0])
            contact = review_partial_face(paths, images, poses, idx, idx + 2)
            if contact and contact["driver"]:
                return dict(contact, previousOnset=found["onset"])
        return found
    return (
        review_outlined_strip(paths, images, poses, len(prefix))
        or review_partial_face(paths, images, poses, len(prefix))
        or result
    )


def contacted_rows(regions, tips):
    """Three adjacent materials across the space between the two visible hands."""
    for mid in regions:
        radius = np.sqrt(mid.area)
        for left in regions:
            step = mid.center - left.center
            pitch = np.linalg.norm(step)
            if (
                left.color == mid.color
                or not 0.76 * radius < pitch < 1.65 * radius
                or step[0] < 0.87 * pitch
                or np.linalg.norm(tips - left.center, axis=1).min() > 0.95 * pitch
            ):
                continue
            for right in regions:
                if right.color in (left.color, mid.color) or not 0.25 * mid.area < min(right.area, left.area):
                    continue
                if (
                    np.linalg.norm(right.center - mid.center - step) < 0.52 * pitch
                    and np.linalg.norm(tips - right.center, axis=1).min() < 0.95 * pitch
                ):
                    yield left, mid, right


def seam_departure(gray, labs, regions, row, geometry, visible=None):
    left, mid, right = row
    step = (right.center - left.center) / 2
    pitch = np.linalg.norm(step)
    axis = step / pitch
    normal = np.array([-axis[1], axis[0]])
    samples = np.arange(-1.62, 1.63, 0.025, dtype=np.float32)
    grid = (
        mid.center
        + samples[:, None, None] * step
        + np.linspace(-0.18, 0.18, 5)[None, :, None] * pitch * normal
    )
    # Sample strips that straddle each seam; locate their best color match
    # along the registered row in units of one sticker spacing.
    offsets = np.arange(-31, 32)
    indices = [np.flatnonzero(abs(samples - seam) < 0.31) for seam in (-0.5, 0.5)]
    hits = anchored_cells(regions, geometry)
    if len(hits) < 2:
        return None
    mask = cell_mask(gray[0].shape, *geometry, hits)
    anchors = [value[1] for value in hits.values()]
    if visible is not None:
        mask &= visible
    fits = held_transforms(gray[0], gray[1:], anchors, pitch, axis, normal, mask)
    if len(fits) != 4:
        return None
    profiles = []
    for mat, lab in zip([np.eye(2, 3), *fits], labs):
        xy = (grid @ mat[:, :2].T + mat[:, 2]).astype(np.float32)
        if (xy < 0).any() or (xy >= np.array(lab.shape[1::-1]) - 1).any():
            break
        profiles.append(np.median(cv2.remap(lab, xy[:, :, 0], xy[:, :, 1], cv2.INTER_LINEAR), axis=1))
    if len(profiles) != 5:
        return None
    losses = np.array(
        [
            [np.abs(profiles[0][idx] - profile[idx + offsets[:, None]]).mean(axis=(1, 2)) for idx in indices]
            for profile in profiles[1:]
        ]
    )
    shifts = offsets[losses.argmin(axis=2)] * 0.025
    previous, start, next_frame, later = shifts
    direction = np.sign(start[0])
    if (
        max(abs(previous)) > 0.05
        or min(direction * start) < 0.025
        or max(abs(start)) > 0.23
        or abs(start[1] - start[0]) > 0.1
        or abs(start).mean() <= abs(previous).mean() + 0.015
    ):
        return None
    baseline = losses[:, :, 31]
    gains = baseline - losses.min(axis=2)
    continuing = (
        (direction * next_frame >= np.maximum(0.125, 1.5 * abs(start)))
        & (direction * later >= 0.25)
        & (gains[2:] > 0.18 * baseline[2:]).all(axis=0)
    )
    if continuing.any() and gains[1].min() > 0.12 and min(baseline[-1]) > 8:
        end = left.center if direction < 0 else right.center
        return end, pitch, direction * axis, fits[2]
    return None


def review_multicolor_row(paths, fields, images, poses, first, stop=None):
    size = np.array(images[0].shape[1::-1])
    grays = [cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) for im in images]
    labs = [cv2.cvtColor(im, cv2.COLOR_BGR2LAB) for im in images]
    for i in range(max(1, first), min(stop or len(paths), len(paths) - 3)):
        tips = np.array(
            [chain(poses.get(paths[i].stem, {}).get("original", {}), d, size)[-1] for d in DIGITS]
        )
        tips = tips[np.isfinite(tips).all(axis=1)]
        if len(tips) < 3:
            continue
        center = np.median(tips, axis=0)
        lo = np.maximum(0, (center - size[1] * 0.42).astype(int))
        hi = np.minimum(size, (center + size[1] * 0.42).astype(int))
        area = np.s_[lo[1] : hi[1] : 3, lo[0] : hi[0] : 3]
        if np.percentile(cv2.absdiff(grays[i][area], grays[i + 2][area]), 97) < 5:
            continue
        grids = face_grids(images[i], center)
        if not grids:
            continue
        bones = [chain(poses.get(paths[i].stem, {}).get("original", {}), d, size) for d in DIGITS]
        visible = visible_face_material(images[i], bones, *grids[0][1:])
        regions = sticker_regions(fields[i], (center, 0.078 * size[1]))
        indices = (i, i - 1, i + 1, i + 2, i + 3)
        gs = [grays[j] for j in indices]
        colors = [labs[j] for j in indices]
        evidence = None
        for row in contacted_rows(regions, tips):
            if any(not visible[tuple(np.rint(r.center).astype(int)[::-1])] for r in row):
                continue
            geometry = matched_face(row, grids)
            if geometry is None:
                continue
            evidence = seam_departure(gs, colors, regions, row, geometry, visible)
            if evidence is not None:
                break
        reason = "two-seams-on-visible-face"
        if evidence is None and grids[0][0] >= 180:
            winners = list(layer_evidence(gs[:4], colors[:4], grids[0], visible))
            if len(winners) == 1:
                evidence = winners[0][:4]
                reason = "neighboring-cells-on-visible-face"
            elif not winners:
                gaps = [geom for geom in face_rows(grids[0]) if pale_seam_opens(gs, colors, geom, visible)]
                if len(gaps) == 1:
                    return dict(
                        onset=[int(f.stem) for f in paths[i : i + 2]],
                        driver=None,
                        rowReview="opening-gap-on-visible-face",
                    )
        if evidence is None:
            continue
        end, pitch, direction, fit = evidence
        digit = contacting_digit(end, pitch, poses, paths[i - 1 : i + 1], size)
        if digit:
            for view in ("original", "reflected"):
                before, after = [
                    chain(poses.get(paths[j].stem, {}).get(view, {}), digit, size)[-2:] for j in (i, i + 2)
                ]
                travel = (after - (before @ fit[:, :2].T + fit[:, 2])) @ direction
                if not np.isfinite(travel).all() or min(travel) < 0.10 * pitch:
                    digit = None
                    break
        return dict(onset=[int(f.stem) for f in paths[i : i + 2]], driver=digit, rowReview=reason)
    return None


def review_late_face(obs, result, source, roi):
    # A later classification can follow a turn with no measured onset and no
    # independent sticker anchor. Search back through that short lead-in only.
    plain = {"driver", "onset", "votes", "previousReview", "pairReview", "bilateralReview"}
    if not result.get("onset") or result.keys() - plain or obs.get("measured") or obs.get("corner_start"):
        return result
    idx = int(np.searchsorted(obs["numbers"], result["onset"][0]))
    if idx < 3 or obs["body_trace"][idx - 1] is not None:
        return result
    paths = obs["rgb_paths"][max(0, idx - 5) : idx + 3]
    if len(paths) < 6:
        return result
    images = native_frames(source, roi, paths)
    if not images:
        return result
    poses = native_proposals(paths)
    if not poses:
        return result
    stop = next(i for i, f in enumerate(paths) if int(f.stem) == result["onset"][0])
    earlier = review_multicolor_row(paths, [contact_materials(im) for im in images], images, poses, 1, stop)
    if earlier is None:
        return result
    return dict(earlier, previousOnset=result["onset"], previousDriver=result["driver"])
