"""Fuse observed browser pose fits with source-image layer motion. Frame numbers alone are insufficient."""

import hashlib
from pathlib import Path
from urllib.parse import quote

import cv2
import numpy as np

from synthetic_fingers import read


def load_review(directory, window, root):
    rows = [*window["preFrames"], *window["frames"]]
    packet = read(Path(root) / (quote(window["id"], safe="~()*!.'-") + ".json"))
    frames = packet["frames"]
    if packet["id"] != window["id"] or len(frames) != len(rows):
        raise ValueError("Review pose window mismatch")
    for row, fit in zip(rows, frames):
        source = directory / f"{row['frame']:03d}.png"
        if (
            row["frame"] != fit["frame"]
            or abs(row["ptsMs"] - fit["ptsMs"]) > 0.001
            or fit["sha256"] != hashlib.sha256(source.read_bytes()).hexdigest()
        ):
            raise ValueError(f"Review pose exposure mismatch: {source}")
    return frames


def layer_geometry(left, right):
    if (
        left["flag"]
        or right["flag"]
        or not left["faces"]
        or not right["rigid"]
        or left.get("axis") != right.get("axis")
        or min(left["valid"], right["valid"]) < 6
    ):
        return None
    delta = np.subtract(right["angles"], left["angles"])
    delta -= delta[1]
    layer = int(np.argmax(np.abs(delta)))
    if not 3 <= abs(delta[layer]) <= 36 or abs(delta[2 - layer]) > 0.65 * abs(delta[layer]):
        return None
    # Project the very same surface with and without layer rotation under the new camera pose.
    base = {f["face"]: np.float32(f["xy"]) for f in right["rigid"]}
    end = {f["face"]: np.float32(f["xy"]) for f in right["faces"]}
    faces = []
    for face in left["faces"]:
        key = face["face"]
        src = np.float32(face["xy"])
        if key not in base or key not in end or cv2.contourArea(src) < 12:
            continue
        rigid = cv2.getPerspectiveTransform(src, base[key])
        moving = cv2.getPerspectiveTransform(src, end[key])
        if (
            not np.isfinite([moving, rigid]).all()
            or cv2.contourArea(base[key]) < 12
            or np.max(np.linalg.norm(base[key] - src, axis=1)) > 0.18 * max(left["width"], left["height"])
        ):
            continue
        faces.append((face["layer"] == layer, src, rigid, moving))
    return layer, float(delta[layer]), faces


def track(gray, other, xy):
    config = dict(winSize=(11, 11), maxLevel=2)
    dst, ok, _ = cv2.calcOpticalFlowPyrLK(gray, other, xy[:, None], None, **config)
    back, seen, _ = cv2.calcOpticalFlowPyrLK(other, gray, dst, None, **config)
    valid = (ok & seen).ravel().astype(bool) & (np.linalg.norm(back[:, 0] - xy, axis=1) < 0.8)
    return dst[:, 0], valid


def project(matrix, xy):
    return cv2.perspectiveTransform(np.ascontiguousarray(xy[:, None], dtype=np.float32), matrix)[:, 0]


def body_transform(src, dst, fixed, pitch):
    body, inliers = cv2.estimateAffinePartial2D(
        src[fixed],
        dst[fixed],
        method=cv2.RANSAC,
        ransacReprojThreshold=max(0.5, 0.035 * pitch),
    )
    if body is None or inliers.sum() < max(4, 0.6 * fixed.sum()):
        return None
    supported = src[fixed][inliers.ravel() != 0]
    if cv2.contourArea(cv2.convexHull(supported)) < 0.35 * pitch**2:
        return None
    return body


def stationary_body_anchors(images, faces, pitch):
    """Locate distinctive stationary color patches on multiple non-turning sticker regions."""
    from pad_track_contact import sticker_material

    height, width = images[0].shape[:2]
    regions = np.zeros((height, width), np.int32)
    for label, (turns, polygon, _, _) in enumerate(faces, 1):
        cv2.fillConvexPoly(regions, np.rint(polygon).astype(np.int32), 0 if turns else label)
    material = np.logical_and.reduce([sticker_material(im) != 0 for im in images])
    samples, paths, labels = [], [], []
    # Bound the sampling density in native pixels as the cube gets larger.
    spacing = max(3, round(0.12 * pitch))
    ys, xs = np.nonzero((material & (regions > 0))[::spacing, ::spacing])
    for y, x in zip(ys * spacing, xs * spacing):
        if min(x, y, width - x - 1, height - y - 1) < 6:
            continue
        ref = images[2][y - 2 : y + 3, x - 2 : x + 3]
        for im in images:
            if cv2.absdiff(ref, im[y - 2 : y + 3, x - 2 : x + 3]).mean() > 4:
                break
            costs = cv2.matchTemplate(im[y - 6 : y + 7, x - 6 : x + 7], ref, cv2.TM_SQDIFF) / ref.size
            centered = costs[4, 4]
            costs[4, 4] = np.inf
            if costs.min() < centered + 12:
                break
        else:
            # Integer template matches can hide subpixel camera motion at a slow onset.
            # Fit the residual color change in both axes and carry the actual body tracks.
            roi = np.s_[y - 2 : y + 3, x - 2 : x + 3]
            texture = images[2][y - 3 : y + 4, x - 3 : x + 4].astype(np.float32)
            dx = (texture[1:-1, 2:] - texture[1:-1, :-2]) * 0.5
            dy = (texture[2:, 1:-1] - texture[:-2, 1:-1]) * 0.5
            jacobian = np.stack((dx, dy), axis=-1).reshape(-1, 2)
            delta = np.stack([(texture[1:-1, 1:-1] - im[roi]).ravel() for im in images], axis=1)
            shifts, _, rank, _ = np.linalg.lstsq(jacobian, delta, rcond=0.01)
            if rank == 2 and np.linalg.norm(shifts, axis=0).max() < 0.5:
                samples.append((x, y))
                paths.append(np.float32([x, y]) + shifts.T)
                labels.append(regions[y, x])
    xy = np.float32(samples)
    if (
        len(xy) < 6
        or (np.unique(labels, return_counts=True)[1] >= 2).sum() < 2
        or cv2.contourArea(cv2.convexHull(xy)) < 0.35 * pitch**2
    ):
        return None
    return np.stack(paths, axis=1)


def observed_layer_motion(images, faces, *, stationary=False):
    """Register the stationary body separately in all three exposure intervals."""
    if not faces or any(im.shape != images[2].shape for im in images):
        return None
    pitch = np.sqrt(np.median([cv2.contourArea(poly) for _, poly, _, _ in faces]))
    # Use the whole fitted cube. The original tight local sticker crop may
    # contain only the turning layer, leaving no stationary body reference.
    area = np.zeros(images[2].shape[:2], np.uint8)
    for _, poly, _, _ in faces:
        cv2.fillConvexPoly(area, np.rint(poly).astype(np.int32), 1)
    h, s, v = cv2.cvtColor(images[2], cv2.COLOR_RGB2HSV).transpose(2, 0, 1)
    color = ((h >= 35) & (s > 85) | (s > 152) | (s < 45) & (v > 147)) & (v > 42)
    mask = area & cv2.dilate(color.astype(np.uint8), np.ones((3, 3), np.uint8))
    gray = [cv2.cvtColor(im, cv2.COLOR_RGB2GRAY) for im in images]
    points = cv2.goodFeaturesToTrack(gray[2], 180, 0.012, max(2, round(0.13 * pitch)), mask=mask)
    if points is None or len(points) < 10:
        return None
    middle = points[:, 0]
    membership = np.full(len(points), -1)
    prediction = np.zeros_like(middle)
    for turning, polygon, rigid, moving in faces:
        inside = np.array([cv2.pointPolygonTest(polygon, tuple(map(float, p)), True) for p in middle]) >= -0.6
        if inside.any():
            membership[inside] = int(turning)
            prediction[inside] = project(moving, middle[inside]) - project(rigid, middle[inside])
    a, v1 = track(gray[2], gray[1], middle)
    pre, v0 = track(gray[1], gray[0], a)
    c, v2 = track(gray[2], gray[3], middle)
    valid = v0 & v1 & v2
    fixed = valid & (membership == 0)
    use = valid & (membership == 1) & (np.linalg.norm(prediction, axis=1) > 0.025 * pitch)
    if stationary:
        anchors = stationary_body_anchors(images, faces, pitch)
        if anchors is None or use.sum() < 4:
            return None
        # Only these independently matched regions constrain the stationary-body hypothesis.
        fixed = np.r_[np.zeros(len(middle), bool), np.ones(len(anchors[2]), bool)]
        use = np.r_[use, np.zeros(len(anchors[2]), bool)]
        prediction = np.vstack((prediction, np.zeros_like(anchors[2])))
        pre, a, middle, c = [np.vstack((xy, ref)) for xy, ref in zip((pre, a, middle, c), anchors)]
    if fixed.sum() < 5 or use.sum() < 4:
        return None
    transforms = []
    for src, dst in ((pre, a), (a, middle), (middle, c)):
        body = body_transform(src, dst, fixed, pitch)
        if body is None:
            return None
        transforms.append(body)
    return (
        pitch,
        middle,
        fixed,
        use,
        prediction,
        transforms,
        ((pre, a), (a, middle), (middle, c)),
    )


def supported_start(images, fits, geom, *, scene=None):
    # Use the well-observed layer at the second exposure as the reference grid for
    # all three intervals, including the small initial displacement and prior rest.
    faces = geom[2]
    if not faces:
        return None
    if scene is None:
        scene = observed_layer_motion(images, faces)
    if scene is None:
        return None
    pitch, middle, fixed, use, prediction, transforms, paths = scene
    residuals = [
        (dst - (src @ body[:, :2].T + body[:, 2])) / pitch for (src, dst), body in zip(paths, transforms)
    ]
    quiet, first, later = residuals
    unit = prediction / np.maximum(1e-5, np.linalg.norm(prediction, axis=1, keepdims=True))
    forward = (first * unit).sum(1)
    follow = (later * unit).sum(1)
    good = (
        use
        & (np.linalg.norm(quiet, axis=1) < 0.045)
        & (forward > 0.023)
        & (follow > 0.055)
        & (forward + follow > 0.105)
        & (forward > 0.65 * np.linalg.norm(first, axis=1))
        & (follow > 0.75 * np.linalg.norm(later, axis=1))
    )
    if good.sum() < max(4, 0.30 * use.sum()) or np.ptp(middle[good], axis=0).max() < 0.55 * pitch:
        return None
    return dict(
        axis=fits[2]["axis"],
        layer=geom[0],
        angleChange=geom[1],
        cornerSupport=int(good.sum()),
        bodySupport=int(fixed.sum()),
        intervalPitch=[float(np.median(v[good])) for v in (forward, follow)],
    )


def delayed_layer_start(images, fits, *, geom=None):
    """Carry the first reliable layer fit back across an unstable axis estimate."""
    if (
        len(images) != 5
        or len(fits) != 5
        or any(im.shape != images[0].shape for im in images)
        or any(r["flag"] or not r["faces"] for r in fits)
    ):
        return None
    if geom is None:
        geom = layer_geometry(fits[3], fits[4])
    if geom is None or layer_geometry(fits[2], fits[3]) is not None:
        return None
    scene = observed_layer_motion(images[1:], geom[2])
    if scene is None:
        return None
    pitch, mid, fixed, use, prediction, transforms, paths = scene
    # The fitted direction must also be observed in the exposure used to identify the layer.
    src, dst = paths[-1]
    residual = dst - (src @ transforms[-1][:, :2].T + transforms[-1][:, 2])
    use = use & (
        (residual * prediction).sum(1)
        > 0.75 * np.linalg.norm(residual, axis=1) * np.linalg.norm(prediction, axis=1)
    )
    use &= np.linalg.norm(residual, axis=1) > 0.055 * pitch
    start = paths[0][0]
    grays = [cv2.cvtColor(im, cv2.COLOR_RGB2GRAY) for im in images[:2]]
    pre, valid = track(grays[1], grays[0], start)
    fixed = fixed & valid
    if fixed.sum() < 5:
        return None
    body = body_transform(pre, start, fixed, pitch)
    if body is None:
        return None
    earlier = (
        pitch,
        mid,
        fixed,
        use & valid,
        prediction,
        [body, *transforms[:2]],
        [(pre, start), *paths[:2]],
    )
    witness = supported_start(images[:4], fits[1:], geom, scene=earlier)
    if witness:
        witness["poseFrames"] = [r["frame"] for r in fits[3:]]
        return witness, scene, geom, body


def corner_rotation_field(clouds, pitch):
    """Fit two image-plane motions, requiring persistent corners on four separate stickers."""
    if len(clouds) < 4:
        return None
    paths = np.concatenate(clouds)
    stickers = np.repeat(np.arange(len(clouds)), [len(cloud) for cloud in clouds])
    shared = np.ones(len(paths), bool)
    transforms, angles = [], []
    for i in (0, 1):
        matrix, inliers = cv2.estimateAffine2D(
            np.ascontiguousarray(paths[:, i]), np.ascontiguousarray(paths[:, i + 1]),
            method=cv2.RANSAC, ransacReprojThreshold=max(.65, .055 * pitch),
        )
        if matrix is None:
            return None
        linear = matrix[:, :2]
        scales = np.linalg.svd(linear, compute_uv=False)
        if np.linalg.det(linear) <= 0 or scales.min() < .8 or scales.max() > 1.2:
            return None
        shared &= inliers.ravel().astype(bool)
        angles.append(float(np.degrees(np.arctan2(linear[1, 0] - linear[0, 1], linear.trace()))))
        transforms.append(matrix)
    centers = []
    for i, cloud in enumerate(clouds):
        kept = shared[stickers == i]
        if kept.sum() >= max(2, .5 * len(cloud)):
            centers.append(np.median(cloud[kept, 0], axis=0))
    if (len(centers) < max(4, .6 * len(clouds)) or min(map(abs, angles)) < 2 or angles[0] * angles[1] <= 0
            or cv2.contourArea(cv2.convexHull(np.float32(centers))) < pitch**2):
        return None
    return transforms, dict(movingStickers=len(centers), observedAngles=angles,
                            motionFit="persistent-sticker-corners")


def rotating_sticker_field(images, fit, exclude=None, *, partial_surfaces=False, use_corners=False):
    """Measure a rotating group of stickers against independently stationary cube surfaces."""
    from pad_track_contact import sticker_material
    from sticker_onset import components

    stickers = components(images[1], intact=True)
    if len(stickers) < 6:
        return None
    cube = np.zeros(images[1].shape[:2], np.uint8)
    for face in fit["faces"]:
        cv2.fillConvexPoly(cube, np.rint(face["xy"]).astype(np.int32), 1)
    gray = [cv2.cvtColor(im, cv2.COLOR_RGB2GRAY) for im in images]
    material = sticker_material(images[1])
    partial_surfaces = partial_surfaces or (exclude is not None and np.any(exclude))
    paths, fixed, moving_polygons, clouds = [], [], [], []
    pitch = np.median([np.sqrt(s["area"]) for s in stickers])
    for s in stickers:
        mask = np.zeros_like(cube)
        cv2.fillPoly(mask, [s["ring"]], 1)
        if exclude is not None and np.any(mask & exclude):
            continue
        corners = cv2.goodFeaturesToTrack(gray[1], 24, .01, 2, mask=mask & material & cube)
        if corners is None:
            continue
        start = corners[:, 0]
        pre, quiet = track(gray[1], gray[0], start)
        mid, seen = track(gray[1], gray[2], start)
        end, follow = track(gray[2], gray[3], mid)
        valid = quiet & seen & follow & (np.linalg.norm(start - pre, axis=1) < .045 * pitch)
        if valid.sum() < max(2, .5 * len(corners)):
            if not partial_surfaces or valid.sum() < 3:
                continue
            # Partial stickers may lose their occluded edge. The surviving corners
            # must span visible texture and reach the same pixels by a direct match.
            direct, visible = track(gray[1], gray[3], start)
            valid &= visible & (np.linalg.norm(direct - end, axis=1) < .8)
            if valid.sum() < 3 or np.ptp(start[valid], axis=0).max() < .3 * pitch:
                continue
        travel = np.stack((mid - start, end - mid))[:, valid]
        delta = np.median(travel, axis=1)
        if np.max(np.linalg.norm(delta, axis=1)) < .035 * pitch:
            fixed.append((False, s["ring"], None, None))
            continue
        if (np.linalg.norm(delta, axis=1) < [.035 * pitch, .065 * pitch]).any():
            continue
        if delta[0] @ delta[1] < .8 * np.prod(np.linalg.norm(delta, axis=1)):
            continue
        center = np.median(start[valid], axis=0)
        paths.append([center, center + delta[0], center + delta.sum(axis=0)])
        if use_corners:
            clouds.append(np.stack((start[valid], mid[valid], end[valid]), axis=1))
        moving_polygons.append(s["ring"])
    if len(paths) < 4:
        return None
    anchors = stationary_body_anchors(images, fixed, pitch) if len(fixed) >= 2 else None
    body_reference = "stationary-stickers"
    if anchors is None and partial_surfaces:
        body_reference = "stationary-face-texture"
        # The far stationary stickers may present just a thin rim. Check their
        # native texture across all exposures, outside the query and moving stickers.
        regions = [(False, face["xy"], None, None) for face in fit["faces"]]
        if exclude is not None:
            rings, _ = cv2.findContours(exclude, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            moving_polygons.extend(rings)
        regions.extend((True, ring, None, None) for ring in moving_polygons)
        anchors = stationary_body_anchors(images, regions, pitch)
    if anchors is None:
        return None
    if use_corners:
        field = corner_rotation_field(clouds, pitch)
        if field is not None:
            field[1].update(stationaryStickers=len(fixed), bodySupport=len(anchors[0]), bodyReference=body_reference)
        return field
    path = np.float32(paths).transpose(1, 0, 2).copy()
    supported = np.ones(len(paths), bool)
    transforms, turns = [], []
    for a, b in zip(path, path[1:]):
        mat, inliers = cv2.estimateAffinePartial2D(a, b, method=cv2.RANSAC, ransacReprojThreshold=max(.65, .06 * pitch))
        if mat is None:
            return None
        supported &= inliers.ravel().astype(bool)
        transforms.append(mat)
        turns.append(float(np.degrees(np.arctan2(mat[1, 0], mat[0, 0]))))
    if supported.sum() < max(4, .6 * len(paths)) or cv2.contourArea(cv2.convexHull(path[0, supported])) < pitch**2:
        return None
    if min(abs(t) for t in turns) < 2 or turns[0] * turns[1] <= 0:
        return None
    summary = dict(movingStickers=int(supported.sum()), stationaryStickers=len(fixed),
                   bodySupport=len(anchors[0]), bodyReference=body_reference, observedAngles=turns)
    return transforms, summary


def paired_exposures(fits, max_gap):
    """First presentation of each exposure in a continuous, verified double cadence."""
    sizes = {(r.get("width"), r.get("height")) for r in fits}
    if len(fits) < 8 or len(sizes) != 1 or any(not r.get("sha256") for r in fits):
        return []
    starts = [0]
    for i, (a, b) in enumerate(zip(fits, fits[1:]), 1):
        if b["frame"] != a["frame"] + 1 or not 0 < b["ptsMs"] - a["ptsMs"] <= max_gap:
            return []
        if a["sha256"] != b["sha256"]:
            starts.append(i)
    lengths = np.diff([*starts, len(fits)])
    if (sum(lengths == 2) < 3 or len(starts) < 4 or any(lengths[1:-1] != 2)
            or max(lengths) > 2
            or any(fits[b]["ptsMs"] - fits[a]["ptsMs"] > max_gap for a, b in zip(starts, starts[1:]))):
        return []
    return starts


def review_onset(window, directory, fits):
    rows = [*window["preFrames"], *window["frames"]]
    old = window["turnOnset"]["frames"]
    audit = dict(rgbFrames=old, frames=None)
    window["reviewLayerAudit"] = audit
    timing = window["turnOnset"]
    timing.pop("sourceExposureFrames", None)
    starts = paired_exposures(fits, window["maxGapMs"])
    speeds = timing.get("speeds", [])
    if starts:
        from sticker_onset import camera_onset

        timing["sourceExposureFrames"] = [rows[i]["frame"] for i in starts]
        # A repeated image supplies neither a quiet interval nor a follow-through.
        changes = set(starts[1:])
        repeats = [i not in changes for i in range(1, len(rows))]
        if not timing.get("rigidCropCandidate"):
            old = None
            for key, source in (("speeds", "rgb-sticker-motion"), ("cornerSpeeds", "rgb-layer-corner-motion")):
                values = timing.get(key, [])
                if len(values) == len(repeats):
                    old = camera_onset(rows, values, window["frames"][0]["frame"], window["maxGapMs"], repeats)
                    if old:
                        timing["source"] = source
                        break
            timing["frames"] = old
        speeds = [speeds[i - 1] for i in starts[1:]] if len(speeds) == len(repeats) else []
        rows = [rows[i] for i in starts]
        fits = [fits[i] for i in starts]
    images = {}
    # Prefer a direct fit. A later RGB boundary can be rewound when several
    # stickers turn twice after a quiet exposure against a stationary body.
    for mode in (("direct", "stationary", "stickers") if old else ("direct", "delayed", "stationary", "stickers")):
        length = 5 if mode == "delayed" else 4
        for i in range(len(rows) - length + 1):
            seq = rows[i : i + length]
            a, b = seq[1:3]
            boundary = b["frame"] - 1
            if old and not old[0] - (12 if starts else 6) <= boundary < old[0]:
                continue
            if b["frame"] < window["frames"][0]["frame"] or any(
                (not starts and y["frame"] != x["frame"] + 1) or not 0 < y["ptsMs"] - x["ptsMs"] <= window["maxGapMs"]
                for x, y in zip(seq, seq[1:])
            ):
                continue
            poses = fits[i : i + length]
            if any(r["flag"] or not r["faces"] for r in poses):
                continue
            geom = layer_geometry(poses[-2], poses[-1])
            if mode == "stickers":
                local = speeds[i:i + 3]
                supported = (len(local) == 3 and all(v is not None for v in local)
                             and local[0] <= .045 and min(local[1:]) >= .026)
                # When grid identities disappear on load, the independent corner channel
                # can propose the follow-through. The rotating field must still verify it.
                corner = window["turnOnset"].get("cornerSpeeds", [])[i:i + 3]
                missing_load = (not starts and old is None and len(local) == len(corner) == 3
                                and local[2] is None and all(v is not None for v in [*local[:2], *corner])
                                and max(local[0], corner[0]) <= .045 and min(local[1], corner[1]) >= .026
                                and corner[2] > corner[1])
                if not (supported or missing_load):
                    continue
            elif geom is None:
                continue
            for row in seq:
                n = row["frame"]
                if n not in images:
                    images[n] = cv2.cvtColor(cv2.imread(str(directory / f"{n:03d}.png")), cv2.COLOR_BGR2RGB)
            rgb = [images[r["frame"]] for r in seq]
            if mode == "stickers":
                field = rotating_sticker_field(rgb, poses[1], partial_surfaces=True, use_corners=missing_load)
                witness = field[1] if field is not None else None
                source = "stationary-body-rotating-stickers"
            elif mode == "stationary":
                scene = observed_layer_motion(rgb, geom[2], stationary=True)
                witness = supported_start(rgb, poses, geom, scene=scene) if scene is not None else None
                source = "review-pose-stationary-stickers"
            elif mode == "direct":
                witness = supported_start(rgb, poses, geom)
                source = "review-pose-rgb-corners"
            else:
                evidence = delayed_layer_start(rgb, poses, geom=geom)
                witness = evidence[0] if evidence else None
                source = "review-pose-backtracked-corners"
            if witness:
                interval = [boundary, b["frame"]]
                audit.update(frames=interval, **witness)
                window["turnOnset"].update(frames=interval, source=source)
                return


def carried_tissue(shot, target, points, digit, *, backward=False):
    """Transport directly labelled tissue one interval, allowing an unlabelled visible endpoint."""
    from finger_surfaces import DIGITS, sample_surface, tip_features

    fields = shot["fields"] if backward else target["fields"]
    if fields is None:
        return points.copy(), np.zeros(len(points), bool)
    forward, reverse = fields[::-1] if backward else fields
    end = points + sample_surface(forward, points)
    cycle = np.linalg.norm(end + sample_surface(reverse, end) - points, axis=1)
    label = sample_surface(target["raw"], end, cv2.INTER_NEAREST)
    skin = sample_surface(tip_features(target["rgb"], preserve_edges=True)[:, :, 0], end)
    before = sample_surface(shot["rgb"], points).astype(float)
    after = sample_surface(target["rgb"], end).astype(float)
    h, w = target["raw"].shape
    valid = (
        ((end >= 0) & (end < [w - 1, h - 1])).all(1)
        & (cycle < 0.75)
        & ((label == 0) | (label == DIGITS.index(digit) + 1))
        & (skin > 0.45)
        & (np.abs(before - after).mean(1) < 17)
    )
    return end, valid


def projection_vote(digit, start, middle, shots, images, geometry, scene):
    from finger_surfaces import native_tissue_motion, describe_chain

    pre, a, b, c = shots
    earlier, v0 = carried_tissue(a, pre, start, digit, backward=True)
    end, v2 = carried_tissue(b, c, middle, digit)
    pitch, _, _, _, _, transforms, _ = scene
    native = [(xy + 0.5) / shot["scale"] - 0.5 for xy, shot in zip((earlier, start, middle, end), shots)]
    body = [src @ matrix[:, :2].T + matrix[:, 2] - src for src, matrix in zip(native, transforms)]
    quiet, first, follow = [dst - src - shift for src, dst, shift in zip(native, native[1:], body)]
    votes = []
    for turns, poly, rigid, moving in geometry[2]:
        if not turns:
            continue
        gaps = np.abs([cv2.pointPolygonTest(poly, tuple(map(float, p)), True) for p in native[2]]) / pitch
        expected = project(moving, native[2]) - project(rigid, native[2])
        length = np.linalg.norm(expected, axis=1)
        unit = expected / np.maximum(0.001, length[:, None])
        along = (first * unit).sum(1)
        residual = np.linalg.norm(follow - expected, axis=1)
        fixed_error = np.linalg.norm(follow, axis=1)
        near = (
            v0 & v2 & (gaps < 0.30) & (length > 0.07 * pitch) & (np.linalg.norm(quiet, axis=1) < 0.12 * pitch)
        )
        if near.sum() < 5:
            continue
        driving = (
            near
            & (along > 0.018 * pitch)
            & (along > 0.63 * np.linalg.norm(first, axis=1))
            & (residual < 0.70 * fixed_error)
            & (residual < 0.56 * length)
        )
        fixed = (
            near
            & (np.linalg.norm(first, axis=1) < 0.06 * pitch)
            & (fixed_error < 0.36 * length)
            & (fixed_error < 0.065 * pitch)
        )
        for role, keep in [("driver", driving), ("support", fixed)]:
            if keep.sum() < max(5, 0.60 * near.sum()) or np.median(gaps[keep]) > 0.24:
                continue
            body_ref = body[2][keep]
            # For a support finger, challenge the measured pixels with the moving-layer hypothesis.
            if role == "support":
                body_ref = body_ref + expected[keep]
            photo = native_tissue_motion(
                images[2], images[3], np.median(body_ref, axis=0), middle[keep], end[keep]
            )
            if not photo:
                continue
            interval = dict(
                frames=[a["row"]["frame"], b["row"]["frame"]],
                start=start[keep],
                end=middle[keep],
                finger=digit,
                sticker=None,
                error=float(np.median(gaps[keep])),
                strength=0.0,
            )
            later = dict(
                interval,
                frames=[b["row"]["frame"], c["row"]["frame"]],
                start=middle[keep],
                end=end[keep],
                error=float(np.median(residual[keep] / pitch)),
                strength=photo["medianRgbGain"],
            )
            chain = describe_chain([interval, later], "projected-layer-tissue")
            chain.update(
                role=role,
                stickerRole="co-moving-reference",
                contactSticker=None,
                medianBodyResidual=float(np.median(fixed_error[keep] / pitch)),
                medianLayerResidual=float(np.median(residual[keep] / pitch)),
                nativeTissueMotion=photo,
            )
            votes.append(chain)
    return votes


def review_driving_finger(window, directory, registration, bank, fits):
    from finger_surfaces import direct_identity_patches, surface_frames

    original = window["strokeEvidence"]["withLeadAndCurl"]
    if original["candidate"] is not None:
        return
    audit = window["reviewFingerAudit"] = dict(status="missing-onset")
    onset = window["turnOnset"]["frames"]
    if not onset:
        return
    rows = [*window["preFrames"], *window["frames"]]
    rows = [r for r in rows if onset[0] - 1 <= r["frame"] <= onset[1] + 1]
    if len(rows) != 4 or any(
        b["frame"] != a["frame"] + 1 or not 0 < b["ptsMs"] - a["ptsMs"] <= window["maxGapMs"]
        for a, b in zip(rows, rows[1:])
    ):
        audit.update(status="incomplete-exposures")
        return
    fs = [fits[r["frame"]] for r in rows]
    geom = layer_geometry(fs[2], fs[3])
    if not geom or any(r["flag"] or not r["faces"] for r in fs):
        audit.update(status="no-reliable-layer-fit")
        return
    shots = list(surface_frames(dict(window, frames=rows), directory, bank, registration))
    pre, a, b, c = shots
    direct = direct_identity_patches(a, b)
    lead = direct_identity_patches(pre, a)
    patches = {k: (np.float32(v["start"]), np.float32(v["end"])) for k, v in direct.items()}
    for digit, patch in lead.items():
        if digit in patches:
            continue
        start = np.float32(patch["end"])
        middle, valid = carried_tissue(a, b, start, digit)
        if valid.sum() >= 5:
            patches[digit] = start[valid], middle[valid]
    audit.update(
        status="no-identified-tissue", direct=sorted(direct), fromLead=sorted(patches.keys() - direct.keys())
    )
    if not patches:
        return
    images = [
        cv2.cvtColor(cv2.imread(str(directory / f"{r['frame']:03d}.png")), cv2.COLOR_BGR2RGB) for r in rows
    ]
    scene = observed_layer_motion(images, geom[2])
    if scene is None:
        audit.update(status="insufficient-body-or-layer-tracks")
        return
    candidates = []
    for digit, (start, middle) in patches.items():
        candidates.extend(projection_vote(digit, start, middle, shots, images, geom, scene))
    drivers = {v["finger"] for v in candidates if v["role"] == "driver"}
    supports = {v["finger"] for v in candidates if v["role"] == "support"} - drivers
    audit.update(status="insufficient-relative-motion", drivers=sorted(drivers), supports=sorted(supports))
    if len(drivers) != 1:
        if drivers:
            audit.update(status="competing-drivers")
        return
    digit = next(iter(drivers))
    rivals = {item["finger"] for item in original["alternatives"]}
    for name in ("obliquePadAudit", "padLoadAudit"):
        rivals.update(window.get(name, {}).get("movingDigits", []))
        rivals.update(window.get(name, {}).get("seatedDigits", []))
    if rivals - {digit} - supports:
        audit.update(status="unresolved-rival", rivals=sorted(rivals - {digit} - supports))
        return
    driver = max(
        (v for v in candidates if v["role"] == "driver"),
        key=lambda v: v["nativeTissueMotion"]["movingSamples"],
    )
    audit.update(status="accepted")
    window["strokeEvidence"]["withLeadAndCurl"] = dict(
        candidate=digit, evidence=driver["evidence"], alternatives=[driver, *original["alternatives"]]
    )


def paired_patch_identity(rgb, points, bank, registration):
    """Ask independent matched camera views which distal tissue occupies a measured trajectory."""
    from finger_surfaces import pad_view_descriptor

    compatible = bank.compatible_layout(rgb)
    if not compatible.any():
        return None
    global_error = ((bank.descriptors - pad_view_descriptor(rgb)) ** 2).mean(1)
    if global_error[compatible].min() > bank.fit_limit * 0.55:
        return None
    x, y = points.T
    h, w = rgb.shape[:2]
    patch = np.s_[max(0, y.min() - 8) : min(h, y.max() + 9), max(0, x.min() - 8) : min(w, x.max() + 9)]
    # Compare the nearby fingers together. The exact tracked samples determine the label.
    query = rgb[patch].astype(np.float32)
    neighborhood_error = np.abs(bank.images[:, patch[0], patch[1]].astype(np.float32) - query).mean((1, 2, 3))
    ranking = neighborhood_error + 80 * global_error
    votes = []
    for group in bank.camera_rows:
        valid = group[compatible[group]]
        if not len(valid):
            continue
        best = {}
        for index in valid[np.argsort(ranking[valid], kind="stable")[:8]]:
            cycle, small, large, parts = bank.alignment(rgb, index, registration)
            supported = (cycle[y, x] < 0.75) & (small[y, x] < 12) & (large[y, x] < 15)
            for label in np.unique(parts[y, x]):
                if not label:
                    continue
                matched = supported & (parts[y, x] == label)
                if matched.sum() < max(5, 0.70 * len(points)):
                    continue
                discrepancy = (
                    ranking[index] + np.median(small[y[matched], x[matched]]) + np.median(large[patch])
                )
                best[label] = min(discrepancy, best.get(label, np.inf))
        ranked = sorted(best, key=best.get)
        if ranked and (len(ranked) == 1 or best[ranked[1]] > 1.18 * best[ranked[0]]):
            votes.append(int(ranked[0]))
    if len(votes) >= 2 and len(set(votes)) == 1:
        return votes[0]
    return None


def conflicting_identity(chain, directory, bank, registration):
    """Check the exact tissue used by the old vote against the role-swapped calibration."""
    from finger_surfaces import DIGITS
    from synthetic_fingers import SIZE, image

    if not chain.get("intervals") or list(chain.get("sampleSize", ())) != list(SIZE):
        return None
    # Adjacent intervals share an exposure. Count its pixels only once.
    samples = {}
    for interval in chain["intervals"]:
        for frame, key in zip(interval["frames"], ("start", "end")):
            points = np.rint(interval[key]).astype(int)
            samples.setdefault(frame, set()).update(map(tuple, points))
    witnesses = {}
    for frame, coords in samples.items():
        xy = np.array(sorted(coords))
        xy = xy[((xy >= 0) & (xy < SIZE)).all(1)]
        if len(xy) < 5:
            continue
        rgb, _ = image(directory / f"{frame:03d}.png")
        labels = bank.predict(rgb, registration)[xy[:, 1], xy[:, 0]]
        counts = np.bincount(labels, minlength=5)
        best = 1 + np.argmax(counts[1:])
        digit = DIGITS[best - 1]
        if counts[best] < max(5, 0.65 * len(xy)):
            label = paired_patch_identity(rgb, xy, bank, registration)
            if (
                label
                and DIGITS[label - 1] != chain["finger"]
                and counts[1 + DIGITS.index(chain["finger"])] <= 0.10 * len(xy)
            ):
                witnesses[frame] = dict(
                    finger=DIGITS[label - 1], total=len(xy), source="independent-camera-patches"
                )
            continue
        if (
            digit != chain["finger"]
            and counts[best] >= max(5, 0.65 * len(xy))
            and counts[1 + DIGITS.index(chain["finger"])] <= 0.10 * len(xy)
        ):
            witnesses[frame] = dict(finger=digit, identified=int(counts[best]), total=len(xy))
    if any(f + 1 in witnesses and witnesses[f]["finger"] == witnesses[f + 1]["finger"] for f in witnesses):
        return witnesses
    return None


def review_with_paired_references(window, directory, registration, bank, fits):
    vote = window["strokeEvidence"]["withLeadAndCurl"]
    if vote["candidate"] is not None:
        if not vote["alternatives"]:
            return
        conflict = conflicting_identity(vote["alternatives"][0], directory, bank, registration)
        if conflict:
            window["pairedReviewAudit"] = dict(status="contradictory-visible-identity", frames=conflict)
            window["strokeEvidence"]["withLeadAndCurl"] = dict(
                candidate=None, evidence="ambiguous", alternatives=vote["alternatives"]
            )
        return
    trial = dict(window, strokeEvidence=dict(window["strokeEvidence"]))
    review_driving_finger(trial, directory, registration, bank, fits)
    audit = trial["reviewFingerAudit"]
    window["pairedReviewAudit"] = audit
    primary = window.get("reviewFingerAudit", {})
    winner = trial["strokeEvidence"]["withLeadAndCurl"]["candidate"]
    if winner and not ((set(primary.get("drivers", ())) - {winner}) or winner in primary.get("supports", ())):
        window["strokeEvidence"]["withLeadAndCurl"] = trial["strokeEvidence"]["withLeadAndCurl"]
    elif winner:
        window["pairedReviewAudit"] = dict(audit, status="disagreement-between-reference-sets")
