"""Check the first displacement of sticker corners in a common face plane."""

import cv2
import numpy as np

from opening_native_slip import native_frames


def face_cells(image):
    lab = cv2.cvtColor(cv2.GaussianBlur(image, (3, 3), 0), cv2.COLOR_BGR2LAB)
    edges = np.maximum.reduce([cv2.Canny(band, 13, 36) for band in cv2.split(lab)])
    interior = 255 - cv2.dilate(edges, np.ones((3, 3), np.uint8))
    contours, _ = cv2.findContours(interior, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    cells = []
    for c in contours:
        area = cv2.contourArea(c)
        x, y, w, h = cv2.boundingRect(c)
        if not (
            w >= 12
            and h >= 6
            and 1.35 * h < w < 3.5 * h
            and 0.65 * w * h < area < 0.035 * image.shape[0] ** 2
        ):
            continue
        cells.append((np.array([x + (w - 1) / 2, y + (h - 1) / 2]), w, h))
    return cells


def side_grid(image):
    cells = face_cells(image)
    grids = []
    for middle, w, h in cells:
        peers = [r for r in cells if 0.68 * w < r[1] < 1.4 * w and 0.6 * h < r[2] < 1.5 * h]
        lefts = [
            r[0]
            for r in peers
            if 0.9 * w < abs(middle[0] - r[0][0]) < 1.8 * w and abs(middle[1] - r[0][1]) < 0.4 * h
        ]
        ups = [
            r[0]
            for r in peers
            if 0.85 * h < middle[1] - r[0][1] < 1.9 * h and abs(middle[0] - r[0][0]) < 0.40 * w
        ]
        for left in lefts:
            for up in ups:
                across = middle - left
                rise = up - middle
                rows = []
                for level in range(3):
                    row = []
                    for col in (-1, 0, 1):
                        center = middle + level * rise + col * across
                        match = min(peers, key=lambda r: np.linalg.norm((r[0] - center) / [w, h]))
                        if np.linalg.norm((match[0] - center) / [w, h]) < 0.38:
                            row.append(match)
                    rows.append(row)
                if min(map(len, rows)) >= 2:
                    grids.append((sum(map(len, rows)), w * h, rows, np.linalg.norm(across)))
    if grids:
        return max(grids, key=lambda item: item[:2])[2:]
    return None


def plane_trace(images):
    grid = side_grid(images[0])
    if grid is None:
        return None
    rows, pitch = grid
    gray = [cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) for im in images]
    points = []
    for row in rows[:2]:
        for center, w, h in row:
            mask = np.zeros_like(gray[0])
            start = np.floor(center - [w / 2 + 2, h / 2 + 2]).astype(int)
            end = np.ceil(center + [w / 2 + 2, h / 2 + 2]).astype(int)
            cv2.rectangle(mask, tuple(start), tuple(end), 255, -1)
            pts = cv2.goodFeaturesToTrack(gray[0], 10, 0.025, max(3, 0.12 * pitch), mask=mask)
            if pts is not None:
                points.extend(pts[:, 0])
    if len(points) < 12:
        return None
    src = np.float32(points)
    trace = []
    for frame in gray[1:]:
        kw = dict(winSize=(13, 13), maxLevel=3)
        dst, ok, _ = cv2.calcOpticalFlowPyrLK(gray[0], frame, src, None, **kw)
        back, seen, _ = cv2.calcOpticalFlowPyrLK(frame, gray[0], dst, None, **kw)
        good = (ok & seen).ravel().astype(bool) & (
            np.linalg.norm(back - src, axis=1) < max(0.75, 0.035 * pitch)
        )
        if good.sum() < 6:
            return None
        src_body = src[good]
        dst_body = dst[good]
        # The held grid spans one plane. Prefer a projective fit; for small
        # translations a similarity fit with tight residuals is sufficient.
        H, mask = cv2.findHomography(src_body, dst_body, cv2.RANSAC, max(0.6, 0.02 * pitch))
        if H is None or mask.mean() < 0.72:
            affine, mask = cv2.estimateAffinePartial2D(
                src_body, dst_body, ransacReprojThreshold=max(0.6, 0.022 * pitch)
            )
            if affine is None or mask.mean() < 0.60:
                return None
            H = np.vstack([affine, [0, 0, 1]])
        held = src_body[mask.ravel().astype(bool)]
        if np.ptp(held[:, 0]) < 0.80 * pitch or np.ptp(held[:, 1]) < 0.30 * pitch:
            return None
        quality = []
        for center, w, h in rows[-1]:
            x, y = np.meshgrid(np.linspace(-0.57, 0.57, 21) * w, np.linspace(-0.58, 0.58, 17) * h)
            xy = (np.stack((x, y), axis=-1) + center).astype(np.float32)
            warped = cv2.perspectiveTransform(xy, H)

            def sample(im, grid):
                return cv2.remap(im, grid[:, :, 0], grid[:, :, 1], cv2.INTER_LINEAR).astype(np.float32)

            if (warped < 0).any() or (warped >= np.array(frame.shape[::-1]) - 1).any():
                return None
            ref = sample(images[0], xy)
            current = sample(images[len(trace) + 1], warped)
            scale = np.std(ref, axis=(0, 1)).max()
            if scale < 7:
                continue
            quality.append(float(np.mean(abs(current - ref)) / scale))
        if len(quality) < 2:
            return None
        trace.append((np.array(quality), np.median(np.linalg.norm(dst[good] - src[good], axis=1)) / pitch))
    return trace


def review_face_grid(obs, result, source, roi, classifier_start, lag):
    """Compare a body-only trigger or a classifier lag with the held face plane."""
    onset = result.get("onset")
    if not onset:
        return result
    index = int(np.searchsorted(obs["numbers"], onset[0]))
    corner = obs.get("corner_start")
    review = result.get("bodyReview", {})
    body_only = (
        review.get("evidence") == "relative-sticker-motion"
        and review.get("previousOnset") is None
        and result["driver"] is None
        and review.get("upperDegrees", 0) * review.get("bodyDegrees", 0) > 0
        and obs.get("measured") is None
        and classifier_start is None
        and not any(result.get("votes", {}).values())
    )
    allowed = {
        "onset",
        "driver",
        "votes",
        "previousReview",
        "pairReview",
        "bilateralReview",
        "placementReview",
    }
    classifier_lag = (
        not result.keys() - allowed
        and (obs.get("measured") is None or obs["measured"][0] > onset[1])
        and lag == 1
        and classifier_start == index + 1
        and result.get("placementReview", {}).get("timing", "original") == "original"
    )
    if corner:
        # A delayed classifier can trigger on the correct corner interval while
        # its global lag correction moves the prediction into a quiet interval.
        expected = obs["numbers"][index + 1 : index + 3].tolist()
        phase = obs.get("body_trace", ())[max(0, index - 1) : index + 3]
        if (
            classifier_lag
            and corner == expected
            and len(phase) == 4
            and all(step is not None and max(step[2:]) < 0.015 for step in phase[:2])
            and phase[3] is not None
            and phase[3][2] > 0.06
            and phase[3][3] > 0.12
            and (phase[2] is None or (phase[2][2] > 0.03 and phase[2][3] > 0.07))
        ):
            return dict(
                result,
                onset=corner,
                fingerEvidenceOnset=onset,
                timingRefinement="corner-crossing-after-stable-body",
            )
        return result
    if not (body_only or classifier_lag) or index < 1:
        return result
    count = 5 if classifier_lag else 4
    paths = obs["rgb_paths"][index - 1 : index - 1 + count]
    if len(paths) != count:
        return result
    images = native_frames(source, roi, paths)
    if len(images) != count:
        return result
    trace = plane_trace([images[1], images[0], images[2], images[3]])
    if trace is None:
        # At steep angles the held plane may be too narrow to fit. An
        # independent registration must see two quiet intervals and then both
        # relative layer slip and image travel at the classifier crossing.
        if classifier_lag and index >= 1:
            phase = obs.get("body_trace", ())[index - 1 : index + 2]
            if (
                len(phase) == 3 and all(step is not None for step in phase)
                and max(max(step[2:]) for step in phase[:2]) < 0.015
                and phase[2][2] > 0.045 and phase[2][3] > 0.10
                and abs(phase[2][0] - phase[2][1]) > 0.40
            ):
                return dict(result, onset=obs["numbers"][index+1:index+3].tolist(),
                            fingerEvidenceOnset=onset, timingRefinement="registered-slip-at-classifier-crossing")
        return result
    (prior, _), (now, travel), (following, total_travel) = trace
    if (
        body_only
        and max(now.max(), following.max(), prior.max()) < 0.30
        and travel > 0.035
        and total_travel > 1.6 * travel
    ):
        return dict(onset=None, driver=None, gridReview="registered-rigid-face")
    if classifier_lag and max(prior.max(), now.max()) < 0.24 and (following > 0.50).sum() >= 2:
        # Re-anchor on the last quiet exposure and verify the departure grows
        # at the same two sticker patches on the following exposure.
        continued = plane_trace(images[2:5])
        if continued is None:
            return result
        initial, later = continued[0][0], continued[1][0]
        if len(initial) != len(later) or ((initial > 0.30) & (later > 1.35 * initial)).sum() < 2:
            return result
        return dict(
            result,
            onset=obs["numbers"][index + 1 : index + 3].tolist(),
            fingerEvidenceOnset=onset,
            timingRefinement="first-registered-row-departure",
        )
    return result
