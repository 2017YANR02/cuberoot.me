"""Measure the break between neighboring colored stickers in the native exposures."""
from collections import defaultdict

import cv2
import numpy as np

from opening_local_contact import moving_pad, track
from opening_native_slip import native_frames, sticker_corners


def sticker_quads(image):
    hue, sat, val = cv2.split(cv2.cvtColor(image, cv2.COLOR_BGR2HSV))
    ridges = cv2.dilate(cv2.Canny(image, 40, 100), np.ones((3, 3), np.uint8))
    interior = (sat > 110) & (val > 50) & (ridges == 0)
    colors = ((hue <= 10) | (hue >= 168), (10 < hue) & (hue <= 23),
              (23 < hue) & (hue < 40), (40 <= hue) & (hue < 92), (92 <= hue) & (hue < 150))
    stickers = []
    for color, selected in enumerate(colors):
        mask = (interior & selected).astype('uint8')
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        for contour in contours:
            area = cv2.contourArea(contour)
            _, _, w, h = cv2.boundingRect(contour)
            if not .00035*hue.size < area < .035*hue.size or area < .4*w*h or min(w, h) < 7:
                continue
            quad = cv2.approxPolyDP(cv2.convexHull(contour), .035*cv2.arcLength(contour, True), True)[:, 0]
            if len(quad) == 4 and abs(cv2.contourArea(quad)-area) <= .2*area:
                stickers.append((color, quad.astype(np.float32)))
    return stickers


def sticker_tracks(frames, detect=None):
    """Carry the identity and vertex ordering only over unambiguous consecutive matches."""
    tracks = []
    previous = {}
    for number, image in enumerate(frames):
        current = (detect or sticker_quads)(image)
        offers = defaultdict(list)
        for key, (color, source) in previous.items():
            matches = []
            for idx, (label, quad) in enumerate(current):
                if label != color:
                    continue
                rotations = np.stack([np.roll(quad, k, axis=0) for k in range(4)])
                costs = np.linalg.norm(rotations-source, axis=2).mean(axis=1)
                best = costs.argmin()
                if costs[best] < .45*np.sqrt(cv2.contourArea(source)):
                    matches.append((idx, rotations[best]))
            if len(matches) == 1:
                idx, aligned = matches[0]
                offers[idx].append((key, aligned))
        previous = {}
        for idx, (color, quad) in enumerate(current):
            key, aligned = offers[idx][0] if len(offers[idx]) == 1 else ((number, idx), quad)
            previous[key] = color, aligned
        tracks.append({key: quad for key, (_, quad) in previous.items()})
    return tracks


def shadow_stickers(image):
    """Retain saturated stickers on a dim side face and neutral light stickers."""
    hsv = cv2.cvtColor(cv2.GaussianBlur(image, (3, 3), 0), cv2.COLOR_BGR2HSV)
    hue, sat, val = cv2.split(hsv)
    colors = ((hue <= 28) | (hue >= 168), (28 < hue) & (hue <= 43),
              (43 < hue) & (hue < 88), (88 <= hue) & (hue <= 143))
    masks = [(sat > 110) & (val > 20) & color for color in colors]
    masks.append((sat < 38) & (val > 95))
    stickers = []
    for label, mask in enumerate(masks):
        interior = cv2.morphologyEx(mask.astype('uint8'), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        contours, _ = cv2.findContours(interior, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        for contour in contours:
            area = cv2.contourArea(contour)
            if not .00025*hue.size < area < .035*hue.size:
                continue
            hull = cv2.convexHull(contour)
            quad = cv2.approxPolyDP(hull, .035*cv2.arcLength(hull, True), True)[:, 0]
            if len(quad) == 4 and abs(cv2.contourArea(quad)-area) < .17*area:
                stickers.append((label, quad.astype(np.float32)))
    return stickers


def rotation(fit):
    return np.degrees(np.arctan2(fit[1, 0]-fit[0, 1], fit[0, 0]+fit[1, 1]))


def held_side(gray, quads, face, fit, pitch, start):
    hull = cv2.convexHull(face.reshape(-1, 2))
    anchors, targets, labels = [], [], []
    for index, quad in enumerate(quads):
        gap = -cv2.pointPolygonTest(hull, tuple(quad.mean(axis=0)), True)
        if not .18*pitch < gap < 1.7*pitch:
            continue
        mask = np.zeros_like(gray[start])
        cv2.fillConvexPoly(mask, quad.astype(np.int32), 255)
        mask = cv2.dilate(mask, np.ones((5, 5), np.uint8))
        points = cv2.goodFeaturesToTrack(gray[start], 24, .002, 3, mask=mask)
        if points is None or len(points) < 3:
            continue
        source = points[:, 0]
        dest = source.copy()
        valid = np.ones(len(source), dtype=bool)
        for step in range(start, start+4):
            dest, visible = track(gray[step], gray[step+1], dest)
            valid &= visible
        valid &= np.linalg.norm(dest-source@fit[:, :2].T-fit[:, 2], axis=1) > .25*pitch
        anchors.extend(source[valid])
        targets.extend(dest[valid])
        labels.extend([index]*int(valid.sum()))
    if len(anchors) < 6:
        return False
    src = np.float32(anchors)
    body, support = cv2.estimateAffinePartial2D(src, np.float32(targets), ransacReprojThreshold=max(1., .04*pitch))
    if body is None:
        return False
    ok = support.ravel().astype(bool)
    return (ok.sum() >= 6 and np.count_nonzero(np.bincount(np.asarray(labels)[ok]) >= 3) >= 2
            and np.linalg.norm(np.ptp(src[ok], axis=0)) > pitch and abs(rotation(body)) < 6
            and abs(rotation(fit)-rotation(body)) > 18)


def rotating_face_start(images, gray, first):
    tracks = sticker_tracks(images, shadow_stickers)
    starts = []
    offsets = (-2, -1, 1, 2, 4)
    for t in range(max(2, first), len(images)-4):
        common = sorted(set(tracks[t]).intersection(*(tracks[t+j] for j in offsets)))
        turns = {}
        for key in common:
            fit, _ = cv2.estimateAffinePartial2D(tracks[t][key], tracks[t+4][key])
            if fit is not None and abs(rotation(fit)) > 18:
                turns[key] = rotation(fit)
        if len(turns) < 3:
            continue
        median = np.median(list(turns.values()))
        keys = [key for key, angle in turns.items() if abs(angle-median) < 8]
        if len(keys) < 3:
            continue
        face = np.float32([tracks[t][key] for key in keys])
        fits = []
        for offset in offsets:
            dest = np.float32([tracks[t+offset][key] for key in keys])
            fit, support = cv2.estimateAffine2D(face.reshape(-1, 2), dest.reshape(-1, 2), ransacReprojThreshold=2.)
            if fit is None or np.count_nonzero(support.reshape(-1, 4).sum(axis=1) >= 2) < max(3, .65*len(keys)):
                break
            fits.append(fit)
        if len(fits) < len(offsets):
            continue
        angles = np.array([rotation(fit) for fit in fits])*np.sign(median)
        if max(abs(angles[:2])) > 3 or angles[2] < 2 or angles[3] < 7 or angles[4] < 18:
            continue
        pitch = np.median([np.sqrt(cv2.contourArea(q)) for q in face])
        others = [q for key, q in tracks[t].items() if key not in keys]
        if held_side(gray, others, face, fits[-1], pitch, t):
            starts.append(t)
    return starts[0] if len(starts) == 1 else None


def midpoint(quad, edge):
    return (quad[edge]+quad[(edge+1) % 4])/2


def neighbors(frame):
    ordered = sorted(frame, key=lambda key: frame[key][:, 1].mean())
    for index, lower in enumerate(ordered):
        low = frame[lower]
        for upper in ordered[:index]:
            high = frame[upper]
            for edge, start in enumerate(low):
                end = low[(edge+1) % 4]
                tangent = end-start
                length = np.linalg.norm(tangent)
                if length < 8 or abs(tangent[0]) < .55*length:
                    continue
                for other, left in enumerate(high):
                    right = high[(other+1) % 4]
                    distance = max(np.linalg.norm(left-end), np.linalg.norm(right-start))
                    if distance < .35*min(length, np.linalg.norm(left-right)):
                        yield lower, upper, edge, other, length, tangent/length


def advancing_at(shifts, index, direction):
    """The reported transition must lie inside the same sustained separation."""
    if not 1 <= index < len(shifts)-1:
        return False
    signed = np.asarray(shifts[index-1:])*direction
    # Units are fractions of the shared edge length. Allow small contour jitter
    # but reject a pause at the reported transition or a return towards rest.
    return (signed[1] > .08 and signed[2]-signed[0] >= .08 and
            np.max(np.maximum.accumulate(signed)-signed) <= .08)


def confirmed_slip(tracks, ref, pair, *, reported=None):
    a, b, i, j, length, unit = pair
    original = tracks[ref][a]
    gap = midpoint(tracks[ref][b], j)-midpoint(original, i)
    shifts = []
    for t in range(ref+1, min(len(tracks), ref+19)):
        if a not in tracks[t] or b not in tracks[t]:
            break
        low, high = tracks[t][a], tracks[t][b]
        undo, _ = cv2.estimateAffine2D(low, original, ransacReprojThreshold=3.)
        if undo is None:
            break
        displacement = undo[:, :2] @ (midpoint(high, j)-midpoint(low, i)) - gap
        shifts.append(displacement @ unit / length)
        if len(shifts) >= 3:
            tail = shifts[-3:]
            if min(tail) > .45 or max(tail) < -.45:
                direction = np.sign(tail[-1])
                if reported is None or advancing_at(shifts, reported-ref-1, direction):
                    return t, unit*direction
                return None
    return None


def outside_corners(gray, quad, seam):
    mask = np.zeros_like(gray)
    cv2.fillConvexPoly(mask, quad.astype(np.int32), 255)
    mask = cv2.dilate(mask, np.ones((5, 5), np.uint8))
    points = cv2.goodFeaturesToTrack(gray, 32, .002, 3, mask=mask)
    if points is None:
        return None
    # Boundary pixels at the original shared seam can follow either layer.
    inward = quad.mean(axis=0)-seam
    pts = points[:, 0]
    return pts[(pts-seam) @ inward > .28*(inward @ inward)]


def seam_start(gray, tracks, ref, pair, confirmation):
    lower, upper, i, j, _, _ = pair
    end, direction = confirmation
    qa, qb = tracks[ref][lower], tracks[ref][upper]
    seam = (midpoint(qa, i)+midpoint(qb, j))/2
    corners = [outside_corners(gray[ref], quad, seam) for quad in (qa, qb)]
    if any(pts is None or len(pts) < 4 for pts in corners):
        return None
    points = np.vstack(corners)
    travel = [0.]
    for current in gray[ref+1:end+1]:
        dest, good = track(gray[ref], current, points)
        positions = []
        for part in (slice(len(corners[0])), slice(len(corners[0]), None)):
            src, dst = points[part][good[part]], dest[part][good[part]]
            if len(src) < 4:
                break
            fit, support = cv2.estimateAffinePartial2D(src, dst, ransacReprojThreshold=1.)
            if fit is None or support.sum() < 4:
                break
            positions.append(fit[:, :2] @ seam + fit[:, 2])
        travel.append((positions[1]-positions[0]) @ direction if len(positions) == 2 else np.nan)
    for t in range(3, len(travel)-1):
        if (max(abs(x) for x in travel[t-2:t]) < 2 and
                min(travel[t:t+2]) >= 2 and max(travel[t:t+2]) >= 3.5 and
                np.isfinite(travel[t-2:t+2]).all()):
            return ref+t-1
    return None


def missing_start(images, gray, first, *, reported=None):
    tracks = sticker_tracks(images)
    starts = defaultdict(list)
    # A disputed onset needs both phases of the reference grid. A search
    # without a timing vote keeps the original two-frame baseline.
    stride = 2 if reported is None else 1
    for ref in range(max(0, first-8)+1, len(images)-6, stride):
        for pair in neighbors(tracks[ref]):
            confirmed = confirmed_slip(tracks, ref, pair, reported=reported)
            if confirmed is None:
                continue
            start = seam_start(gray, tracks, ref, pair, confirmed)
            if start is not None and start >= first and (reported is None or start >= ref+3):
                starts[pair[:2]].append((ref, start))
    times = [t for votes in starts.values() if votes[-1][0]-votes[0][0] >= 2
             for _, t in votes]
    if not times:
        return None
    start = max(times)
    if start-min(times) > 2 or (reported is not None and start >= reported):
        return None
    return start


def relative_angle(points, gray, other, span):
    dst, good = track(gray, other, points)
    upper = good & (points[:, 1] < np.percentile(points[:, 1], 49))
    lower = good & (points[:, 1] >= np.percentile(points[:, 1], 65))
    if min(upper.sum(), lower.sum()) < 8:
        return None
    body, keep = cv2.estimateAffinePartial2D(points[lower], dst[lower], ransacReprojThreshold=1.5)
    face, support = cv2.estimateAffine2D(points[upper], dst[upper], ransacReprojThreshold=1.8)
    if body is None or face is None or keep.sum() < 6 or support.sum() < 10:
        return None
    if cv2.contourArea(cv2.convexHull(points[upper][support.ravel().astype(bool)])) < .065*span**2:
        return None
    # Rotation of the layer's local affine after removing the held body's similarity.
    if np.linalg.det(body[:, :2]) < .1 or np.linalg.det(face[:, :2]) <= 0:
        return None
    relative = face[:, :2] @ np.linalg.inv(body[:, :2])
    return np.degrees(np.arctan2(relative[1, 0]-relative[0, 1], np.trace(relative)))


def accelerating_turn(images, gray, peak):
    directions = []
    for ref in (peak-8, peak-5):
        features = sticker_corners(images[ref], gray[ref])
        if features is None:
            return False
        pts, span = features
        angles = [relative_angle(pts, gray[ref], gray[t], span) for t in range(peak-2, peak+2)]
        if any(a is None for a in angles):
            return False
        directions.append(np.sign(angles[-1]))
        rest, loading, start, release = np.array(angles)*directions[-1]
        if not (abs(rest) < .65 and abs(loading) < 1.5 and start >= 2.
                and start-loading > .8 and release > max(4., 1.6*start)):
            return False
    return directions[0] == directions[1]


def unresolved_onset(result):
    # Only arbitrate the initial timing votes. A previous geometric or contact
    # review may already have independently settled the time while leaving the digit open.
    return (result.get('onset') is not None and result.get('driver') is None and
            result.keys() <= {'onset', 'driver', 'votes', 'previousReview', 'pairReview', 'bilateralReview'})


def eligible(result):
    return result.get('onset') is None or unresolved_onset(result) or ('padFollowReview' in result and
            result.get('driver') is not None and not any(key in result for key in
            ('nativeSlipReview', 'localContactReview', 'earlyContactReview')))


def review_sticker_seam(obs, result, video, roi):
    if not eligible(result):
        return result
    prefix = obs.get('prefix_paths', [])
    paths = [*prefix, *obs['rgb_paths']]
    onset = result.get('onset')
    retime_pad = onset is not None and result.get('driver') is not None
    peak = None
    if onset is not None:
        peak = next((i for i, f in enumerate(paths) if int(f.stem) == onset[0]), None)
        if peak is None or peak < len(prefix) or peak+1 >= len(paths) or int(paths[peak+1].stem) != onset[1]:
            return result
        if obs.get('measured') == onset == obs.get('corner_start') and not retime_pad:
            return result
    if retime_pad:
        if (peak <= len(prefix) or peak < 8
                or not any(onset[0] <= n <= onset[1]+1 for n in result['padFollowReview'].get('contactFrames', ()))):
            return result
        paths = paths[peak-8:peak+2]
    elif not 12 <= len(paths) <= 40:
        return result
    if any(int(b.stem) != int(a.stem)+1 for a, b in zip(paths, paths[1:])):
        return result
    images = native_frames(video, roi, paths)
    if not images:
        return result
    gray = [cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) for im in images]
    evidence = 'angular-acceleration' if retime_pad else 'seam-slip'
    if retime_pad:
        if not accelerating_turn(images, gray, 8):
            return result
        start, driver = 7, result['driver']
    else:
        start = missing_start(images, gray, len(prefix), reported=peak)
        if start is None and onset is None:
            start = rotating_face_start(images, gray, len(prefix))
            evidence = 'rotating-face-and-held-side'
        if start is None:
            return result
        driver = moving_pad(images, gray, paths, start)
    if onset is not None and not retime_pad:
        evidence = 'seam-slip-through-reported-onset'
    return dict(result, onset=[int(f.stem) for f in paths[start:start+2]], driver=driver,
                stickerSeamReview=dict(previousOnset=onset, evidence=evidence))
