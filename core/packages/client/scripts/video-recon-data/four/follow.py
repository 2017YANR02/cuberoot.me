"""Offline 4x4 crop tracker. Only image measurements enter this stage.

The generic cube detector may see a cube-shaped logo, a second competitor,
or a different puzzle. Keep several hypotheses and find one continuous track.
"""

import hashlib
from threading import local
from collections import deque
from concurrent.futures import ThreadPoolExecutor
import json
import math
import os
import struct
import sys
import time
from pathlib import Path

import cv2 as cv
import numpy as np

cv.setNumThreads(1)
NET = 256
_preview = os.environ.get("CUBEROOT_TRACKING_PREVIEW")
_next_preview = 0.0


def preview_due():
    """Throttle before decoding a survey JPEG. CLI jobs don't make previews."""
    global _next_preview
    if not _preview or time.monotonic() < _next_preview:
        return False
    _next_preview = time.monotonic() + .15
    return True


def preview_packet(image, index, timestamp, detection=None):
    try:
        # The survey provides a measured box. Pass its size through to the
        # shared pose estimator. A final tracked crop needs no further slicing.
        size = 0
        if detection is not None:
            x, y, w, h, confidence = detection
            if confidence < .06 or min(w, h) < 8:
                return
            if image.ndim != 3:
                image = cv.imdecode(image, cv.IMREAD_COLOR)
            if image is None or not (0 <= x < image.shape[1] and 0 <= y < image.shape[0]):
                return
            side = min(max(image.shape[:2]), round(1.6 * max(w, h)))
            image = cv.getRectSubPix(image, (side, side), (float(x), float(y)))
            size = 160 * max(w, h) / side
        small = cv.resize(image, (160, 160), interpolation=cv.INTER_AREA)
        header = struct.pack("<Idf", int(index), float(timestamp), float(size))
        return header + cv.cvtColor(small, cv.COLOR_BGR2RGBA).tobytes()
    except (cv.error, ValueError, OverflowError, struct.error):
        return


def publish_preview(image, index, timestamp, detection=None):
    """Publish one complete crop with its source clock, never the full recording."""
    if not _preview:
        return
    try:
        data = preview_packet(image, index, timestamp, detection)
        if not data:
            return
        file = Path(_preview)
        tmp = file.with_suffix(".part")
        tmp.write_bytes(data)
        tmp.replace(file)
    except (OSError, cv.error, ValueError, OverflowError, struct.error):
        # A missing preview must never stop the detector.
        return


models = Path(__file__).resolve().parents[3] / "public/vendor/video-recon/models"
bbox = json.loads((models / "detector.json").read_bytes())["bbox"]
model = models / bbox["file"]
if (
    not hashlib.sha256(model.read_bytes())
    .hexdigest()
    .startswith(model.name.split(".")[-2])
):
    raise ValueError("Cube detector checksum mismatch")
# A single OpenCV net is stateful. Each lane owns one instance, reused for
# both passes. Bound the outstanding *decoded frames*, including slow runs.
worker = local()
engine = os.environ.get("CUBEROOT_FOUR_BACKEND", "opencv")
if engine not in ("opencv", "ort"):
    raise ValueError("Expected CUBEROOT_FOUR_BACKEND=opencv or ort")


class CpuDetector:
    """A session belongs to one existing worker, without another thread pool."""

    def __init__(self):
        import onnxruntime as ort

        opts = ort.SessionOptions()
        opts.intra_op_num_threads = 1
        opts.inter_op_num_threads = 1
        opts.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
        self.session = ort.InferenceSession(
            str(model), sess_options=opts, providers=["CPUExecutionProvider"]
        )
        self.name = self.session.get_inputs()[0].name

    def __call__(self, image):
        return self.session.run(None, {self.name: image})[0][0]


def detector_tensor(image):
    return cv.dnn.blobFromImage(image, 1 / 255, swapRB=True)


def predict(image):
    if not hasattr(worker, "net"):
        worker.net = (
            CpuDetector() if engine == "ort" else cv.dnn.readNetFromONNX(str(model))
        )
    blob = detector_tensor(image)
    if engine == "ort":
        return worker.net(blob)
    worker.net.setInput(blob)
    return worker.net.forward()[0]


def preview_four(image, index, detection=None):
    # The 25 fps working copy can preserve the original pictures at a
    # different rate. Always use the original video clock in the preview.
    times = config.get("frameTimes")
    if times and not 0 <= index - a0 < len(times):
        return
    timestamp = times[index - a0] if times else config.get("offset", 0) + index / 25
    publish_preview(image, index, timestamp, detection)


def ordered(pool, fn, lanes, area=None):
    pending = deque()
    for i, frame in enumerate(stream(a0, z0), a0):
        if area and preview_due():
            # The second pass already has an active region. Preview only a
            # measured box near that region, not the largest object on the mat.
            x, y, w, h, p = area["prior"][i - a0]
            center = area["center"]
            if math.hypot(x - center["x"], y - center["y"]) < area["medianWidth"] * 1.5:
                preview_four(frame, i, (x, y, w, h, p))
        pending.append(pool.submit(fn, frame))
        if len(pending) >= lanes + 2:
            yield pending.popleft().result()
    while pending:
        yield pending.popleft().result()


def stream(a, b):
    cap = cv.VideoCapture(str(video))
    try:
        if not cap.isOpened() or abs(cap.get(cv.CAP_PROP_FPS) - 25) > 0.0001:
            raise ValueError("Expected a 25 fps video")
        cap.set(cv.CAP_PROP_POS_FRAMES, a)
        for i in range(a, b):
            ok, frame = cap.read()
            if (
                not ok
                or round(cap.get(cv.CAP_PROP_POS_FRAMES)) != i + 1
                or frame.shape[:2] != (H, W)
            ):
                raise ValueError(
                    f"Unexpected source dimensions or timestamp at frame {i}"
                )
            yield frame
    finally:
        cap.release()


def whole_input(im):
    # Letterbox with a short side aligned to the detector stride.
    factor = 640 / max(W, H)
    w, h = round(W * factor), round(H * factor)
    dx = (-w) % 32
    dy = (-h) % 32
    row = cv.resize(im, (w, h), interpolation=cv.INTER_LINEAR)
    padded = cv.copyMakeBorder(
        row,
        dy // 2,
        dy - dy // 2,
        dx // 2,
        dx - dx // 2,
        cv.BORDER_CONSTANT,
        value=(114, 114, 114),
    )
    return padded, (dx, dy)


def whole(im):
    padded, padding = whole_input(im)
    return whole_box(predict(padded), padding)


def whole_box(result, padding):
    dx, dy = padding
    x, y, w, h, p = map(float, result[:, np.argmax(result[4])])
    scale = max(W, H) / 640
    return [(x - dx // 2) * scale, (y - dy // 2) * scale, w * scale, h * scale, p]


def region(points):
    diam = points[:, 2:4].max(axis=1)
    ok = points[:, 4] >= bbox["threshold"]
    if not ok.any():
        raise ValueError("No usable detection")
    unit = float(np.median(diam[ok]))
    valid = ok & (diam > 0.50 * unit) & (diam < 1.9 * unit)
    centers = points[valid, :2]
    if not len(centers):
        raise ValueError("Unstable cube diameter")
    center = np.sort(centers, axis=0)[len(centers) // 2]
    valid &= np.linalg.norm(points[:, :2] - center, axis=1) < 4.5 * unit
    ids = np.flatnonzero(valid)

    def sustained(i):
        return any(
            i != j
            and valid[j]
            and np.linalg.norm(points[i, :2] - points[j, :2]) < 1.3 * unit
            for j in range(max(i - 2, 0), min(i + 3, len(points)))
        )

    subset = points[[int(i) for i in ids if sustained(i)]]
    if not len(subset):
        raise ValueError("No stable track")
    low = (subset[:, :2] - subset[:, 2:4] / 2).min(axis=0) - 0.4 * unit
    high = (subset[:, :2] + subset[:, 2:4] / 2).max(axis=0) + 0.4 * unit
    pad = round(0.65 * unit)
    x, y = np.maximum(0, np.floor(low / 2) * 2 - pad).astype(int)
    r, b = np.minimum([W, H], np.ceil(high / 2) * 2 + pad).astype(int)
    return {
        "center": {"x": float(center[0]), "y": float(center[1])},
        "medianWidth": unit,
        "area": list(map(int, (x, y, r - x, b - y))),
    }


def active_region(original, survey, width, height):
    """Reacquire the moving cube when a larger static puzzle dominates."""
    pilot = survey.get("summary")
    if not pilot or pilot.get("coverage", 0) < 0.65 or pilot.get("samples", 0) < 25:
        return original
    sx, sy = width / pilot["width"], height / pilot["height"]
    x, y = pilot["center"]["x"] * sx, pilot["center"]["y"] * sy
    typical = pilot["scale"] * 0.5 * (sx + sy)
    unit = 1.35 * typical
    if not (0 <= x < width and 0 <= y < height and unit >= 16):
        return original
    if original:
        old = original["center"]
        distance = math.hypot(x - old["x"], y - old["y"])
        # The pilot is independent of the bounding-box model. Prefer the
        # existing trajectory unless the two see different objects and
        # there is independent evidence for a competing stationary target.
        if distance < 1.65 * max(original["medianWidth"], unit):
            return original
        if pilot.get("distractor", 0) < 0.25 and original["medianWidth"] <= 2 * typical:
            return original
    pad = 2.45 * unit
    x0, x1 = max(0, round(x - pad)), min(width, round(x + pad))
    y0, y1 = max(0, round(y - pad)), min(height, round(y + pad))
    return {
        "center": {"x": x, "y": y},
        "medianWidth": unit,
        "area": [x0, y0, x1 - x0, y1 - y0],
        "pilot": True,
    }


def detector_input(im, area, resize=cv.resize):
    x, y, w, h = area
    fac = 640 / max(w, h)
    fw, fh = round(w * fac), round(h * fac)
    nw = (fw + 31) // 32 * 32
    nh = (fh + 31) // 32 * 32
    dx = (nw - fw) // 2
    dy = (nh - fh) // 2
    small = resize(
        im[y : y + h, x : x + w],
        (fw, fh),
        interpolation=cv.INTER_AREA if fac < 1 else cv.INTER_LINEAR,
    )
    framed = cv.copyMakeBorder(
        small,
        dy,
        nh - dy - fh,
        dx,
        nw - dx - fw,
        cv.BORDER_CONSTANT,
        value=(114, 114, 114),
    )
    return framed, (x, y, dx, dy, fac)


def detect(im, area):
    framed, transform = detector_input(im, area)
    return detector_boxes(predict(framed), transform)


def detector_boxes(raw, transform):
    x, y, dx, dy, fac = transform
    assert raw.shape[0] == 5
    ids = np.argsort(-raw[4])
    found = []
    for idx in ids[:160]:
        px, py, bw, bh, p = map(float, raw[:, idx])
        if p < 0.015 and len(found):
            break
        px = (px - dx) / fac + x
        py = (py - dy) / fac + y
        bw /= fac
        bh /= fac
        if any(
            (px - u) ** 2 + (py - v) ** 2 < (0.25 * max(a, b, bw, bh)) ** 2
            for u, v, a, b, _ in found
        ):
            continue
        found.append([px, py, bw, bh, p])
        if len(found) == 7:
            break
    return found


def additional(sel, poses_only=None):
    # The browser can pass only the pose records. Neither path needs the
    # two image planes when recovering the camera's original field of view.
    with (root / "context.bin").open("rb") if poses_only is None else poses_only as f:
        m, w, h, L = map(int, struct.unpack("4f", f.read(16)))
        q = np.array([sel["width"] * W / w, sel["height"] * H / h])
        off = np.array([sel["x"] * W, sel["y"] * H])
        for i in range(m):
            meta = struct.unpack("8f", f.read(32))
            k = int(meta[-1])
            poses = np.frombuffer(f.read(52 * k), dtype="f").reshape((-1, 13))
            if poses_only is None:
                f.seek(w * h * 2, 1)
            group = [
                [*((np.array(meta[1:3])) * q + off), L * q.mean() * 1.4, 0.11, 2],
                [*((np.array(meta[4:6])) * q + off), L * q.mean() * 1.4, 0.26, 2],
            ]
            for a in poses[:2]:
                group.append([*(a[:2] * q + off), a[2] * q.mean() * 4.25, 0.27, 2])
            yield group


def mask(image, area, unit):
    x, y, w, h = area
    small = cv.resize(
        image[y : y + h, x : x + w], (w // 4, h // 4), interpolation=cv.INTER_AREA
    )
    b, g, r = np.split(small.astype(np.int16), 3, axis=-1)
    b = b.squeeze()
    g = g.squeeze()
    r = r.squeeze()
    # Restrict light reds to the high-saturation band. Dark blues are common outside the puzzle.
    points = [
        (r > 160) & (b > 137) & (g > 155) & (abs(r - g) < 24) & (abs(b - r) < 42),
        (r > 110) & (r > 1.65 * g) & (r > 1.65 * b) & (g < 0.46 * r),
        (g > 73) & (g - r > 26) & (g - b > 24),
        (r > 105) & (g > 0.78 * r) & (r > 0.68 * g) & (b < 0.66 * np.minimum(g, r)),
        (r > 138) & (g > 0.33 * r) & (g < 0.79 * r) & (b < 0.26 * r),
        (b > 85) & (r < 0.70 * b) & (g < 0.71 * b) & (b - r > 40),
    ]
    weight = np.array([0.20, 0.83, 1.0, 1.0, 0.84, 0.18], np.float32)

    def score(sz):
        k = round(sz * unit / 4)
        a = cv.boxFilter(
            np.stack(points, -1).astype(np.float32),
            -1,
            (k, k),
            normalize=True,
            borderType=cv.BORDER_CONSTANT,
        )
        mix = np.minimum(a, 0.19) @ weight
        return mix + 0.12 * (a @ weight)

    scoremap = 0.5 * score(0.94) + 0.50 * score(0.68)
    M = scoremap.copy()
    peaks = []
    for _ in range(3):
        _, v, _, (i, j) = cv.minMaxLoc(M)
        if v < 0.045:
            break
        peaks.append([x + i * 4 + 2, y + j * 4 + 2, unit, 0.18, 3])
        cv.circle(M, (i, j), int(0.75 * unit / 4), 0, -1)

    def quality(cx, cy):
        i = int((cx - x) / 4)
        j = int((cy - y) / 4)
        return (
            float(scoremap[j, i])
            if 0 <= i < scoremap.shape[1] and 0 <= j < scoremap.shape[0]
            else 0.0
        )

    return quality, peaks


def sticker_patches(image, group, unit):
    # Reject duplicates before matching. A detector can output several boxes
    # for the same object, especially one with an unobstructed solved face.
    patches = []
    for x, y, w, h, p in group:
        a = max(w, h)
        if p < 0.20 or not 0.50 * unit < a < 1.93 * unit:
            continue
        if any(math.hypot(x - px, y - py) < 0.60 * unit for px, py, _ in patches):
            continue
        r = round(0.31 * a)
        u, v = round(x), round(y)
        if not (r > 1 and r <= u <= W - r and r <= v <= H - r):
            continue
        tile = image[v - r : v + r, u - r : u + r]
        patches.append((x, y, cv.resize(tile, (12, 12), interpolation=cv.INTER_AREA)))
    return patches


def suppress_spares(rows, samples, unit, track):
    # Compare the interior in cube coordinates, so small camera shifts and
    # changes in apparent size are not mistaken for turning stickers.
    pairs = []
    for i in range(4, len(samples)):
        old = samples[i - 4]
        if not old or len(samples[i]) < 2:
            continue
        active, still = [], []
        for x, y, patch in samples[i]:
            u, v, other = min(old, key=lambda t: math.hypot(x - t[0], y - t[1]))
            if math.hypot(x - u, y - v) > 0.55 * unit:
                continue
            delta = cv.absdiff(patch, other).mean()
            if delta < 14:
                still.append((x, y))
            if delta > 25:
                active.append((x, y))
        for x, y in still:
            for u, v in active:
                if math.hypot(x - u, y - v) > unit:
                    pairs.append((i, x, y, u, v))
    # Require repeated simultaneous observations of two distinct cubes.
    # A pause, a release or an isolated false positive cannot trigger it.
    count = len({p[0] for p in pairs})
    # A spare elsewhere in the picture should not alter a good track.
    # Correct only repeated locks onto the static member of the pair.
    locks = {
        i for i, x, y, _, _ in pairs
        if math.hypot(track[i, 0] - x, track[i, 1] - y) < 0.50 * unit
    }
    if count < max(11, 0.15 * len(samples)) or len(locks) < max(5, 0.10 * count):
        return count, len(locks), False
    times = np.array([p[0] for p in pairs])
    xy = np.array([p[1:] for p in pairs])
    for i, row in enumerate(rows):
        # Estimate the two positions from neighboring paired observations,
        # including frames on the far side of brief hand occlusions.
        nearby = xy[np.argsort(np.abs(times - i), kind="stable")[:11]]
        center = np.median(nearby[:, :2], axis=0)
        if (np.linalg.norm(nearby[:, :2] - center, axis=1) < 0.35 * unit).sum() < 3:
            continue
        dist = np.linalg.norm(row[:, :2] - center, axis=1) / unit
        row[:, 6] -= 8 * np.clip((0.78 - dist) / 0.25, 0, 1)
        moving = np.median(nearby[:, 2:], axis=0)
        if np.linalg.norm(moving - center) > unit:
            gap = np.linalg.norm(row[:, :2] - moving, axis=1) / unit
            row[:, 6] -= 1.5 * np.clip(gap - 0.60, 0, 1.5)
            # If the detector only sees a spare, provide a location proposal
            # with no detection or sticker confidence to bridge the gap.
            if gap.min() > 0.25:
                rows[i] = np.vstack([row, [*moving, unit, 0, 4, 0, -0.15]])
    return count, len(locks), True


def select_track(rows, unit):
    # Link detections across time; do not interpolate between detections on a logo and the cube.
    def step(i, x, y):
        a = x[:, None, :2] - y[None, :, :2]
        disp = np.linalg.norm(a, axis=-1) / unit
        scale = np.abs(np.log(x[:, None, 2] / y[None, :, 2]))
        return (
            np.minimum(150, 1.2 * disp + 6.8 * disp**2) + 0.42 * scale + 1.4 * scale**2
        )

    dp = rows[0][:, 6]
    previous = []
    for i in range(1, len(rows)):
        joint = dp[:, None] - step(i, rows[i - 1], rows[i])
        previous.append(joint.argmax(0))
        dp = rows[i][:, 6] + joint.max(0)
    k = int(dp.argmax())
    selected = []
    for i in range(len(rows) - 1, -1, -1):
        selected.append(rows[i][k])
        if i:
            k = int(previous[i - 1][k])
    return np.array(selected[::-1])


def bridge_missing(track, unit):
    # The moving cube can be put down while a spare hides it from the
    # detector. If nearby observations disagree with the old activity
    # center, interpolate the crop only, retaining zero confidence.
    visible = np.flatnonzero(track[:, 4] != 4)
    for a, b in zip(visible, visible[1:]):
        if b - a <= 2:
            continue
        left = np.median(track[max(a - 2, 0) : a + 1, :2], axis=0)
        right = np.median(track[b : b + 3, :2], axis=0)
        gap = track[a + 1 : b, :2]
        midpoint = (left + right) / 2
        if (
            np.linalg.norm(right - left) < unit
            and np.linalg.norm(np.median(gap, axis=0) - midpoint) > 0.5 * unit
        ):
            gap[:] = np.linspace(left, right, b - a + 1)[1:-1]


def choose(sel, old, found, *, frames=None, context=None, lock=True):
    loc = additional(config["crop"]) if context is None else context
    frames = stream(a0, z0) if frames is None else frames
    rows, samples = [], []
    for image, group, aux in zip(frames, found, loc):
        measure_frame(sel, old, rows, samples, image, group, aux, lock=lock)
    return choose_track(sel, rows, samples)


def measure_frame(sel, old, rows, samples, image, group, aux, *, lock=True):
    """Consume the detector and camera data for one picture, in source order."""
    j = len(rows)
    area, unit = sel["area"], sel["medianWidth"]
    samples.append(sticker_patches(image, group, unit))
    quality, peaks = mask(image, area, unit)
    options = []
    for tid, items in enumerate([group, [old[j]]]):
        for cx, cy, w, h, v in items:
            a = max(w, h)
            if not (
                0.5 * unit < a < 1.93 * unit
                and area[0] < cx < area[0] + area[2]
                and area[1] < cy < area[1] + area[3]
            ):
                continue
            options.append([cx, cy, a, v, tid])
    options += aux + peaks
    useful = []
    for cx, cy, a, v, source in options:
        if not (0 <= cx < W and 0 <= cy < H and 0.47 * unit < a < 2.05 * unit):
            continue
        m = quality(cx, cy)
        prior = (
            2.15 * v
            if source == 0
            else 1.72 * v
            if source == 1
            else 0.3
            if source == 2
            else 0.04
        )
        s = (
            9.4 * m
            + prior
            - 1.41 * math.log(a / unit) ** 2
            - 0.035 * ((cx - sel["center"]["x"]) / unit) ** 2
        )
        useful.append([cx, cy, a, v, source, m, s])
    if not useful:
        if j == 0:
            raise ValueError("No initial position")
        # A bad frame may be fully occluded. Carry the previous location at zero confidence.
        top = rows[-1][np.argmax(rows[-1][:, 6])]
        useful = [[float(top[0]), float(top[1]), unit, 0, 4, 0, -1]]
    # Use confidence to disambiguate *objects*. Within the same cube
    # keep the colour and motion centres for the temporal fit. Forcing
    # the detector box on individual frames produces a jerk whenever
    # fingers move across its edge, even for a stationary cube.
    locked = [item for item in useful if item[4] == 0 and item[3] >= 0.55]
    if lock and locked:
        useful = [
            item for item in useful
            if item[4] == 0
            or min(
                math.hypot(item[0] - target[0], item[1] - target[1])
                for target in locked
            ) <= 0.85 * unit
        ]
    rows.append(np.asarray(useful))


def choose_track(sel, rows, samples):
    unit = sel["medianWidth"]
    if len(rows) != z0 - a0:
        raise ValueError("Measurements and frames do not match")

    best = select_track(rows, unit)
    paired, locks, corrected = suppress_spares(rows, samples, unit, best)
    if corrected:
        best = select_track(rows, unit)
        bridge_missing(best, unit)
    # Weights for the motion of the centre and for the apparent scale are independent.
    idx = np.arange(len(rows))
    size = best[:, 2]
    center = best[:, :2]
    sizes = np.array([np.median(size[max(0, i - 5) : i + 6]) for i in idx])
    avg = np.array(
        [
            np.average(
                center[np.clip(i + np.arange(-2, 3), 0, len(idx) - 1)],
                axis=0,
                weights=[0.06, 0.23, 0.42, 0.23, 0.06],
            )
            for i in idx
        ]
    )
    # During release, smooth less. Retain the table view for the starting position.
    shift = np.linalg.norm(center - avg, axis=1) / unit
    w = np.clip((shift - 0.055) * 3.2, 0, 0.88)
    c = avg * (1 - w[:, None]) + center * w[:, None]
    robust = np.median(sizes[25:-25])
    edges = []
    for i in idx:
        radius = max(1.50 * robust, sizes[i] * 1.40)
        if i < 21 or i >= len(idx) - 22:
            radius = max(radius, 1.74 * unit, 1.32 * size[i])
        if best[i][4] < 2 and best[i][3] > 0.62:
            radius = max(radius, size[i] * 1.19)
        edges.append(radius)
    edges = np.array(
        [
            max(
                float(edges[j]) * (0.94 ** abs(i - j))
                for j in range(max(0, i - 5), min(i + 6, len(rows)))
            )
            for i in idx
        ]
    )
    rect = []
    for i in idx:
        a = max(4, min(W, H, round(edges[i] / 2) * 2))
        x, y = np.clip(np.rint(c[i] - a / 2), 0, [W - a, H - a]).astype(int)
        rect.append([int(x), int(y), a])
    frac = best[:, 2] / np.array(rect)[:, 2]

    return {
        "a": a0,
        "z": z0,
        "fps": 25,
        "size": NET,
        "measured": np.round(best, 4).tolist(),
        "boxes": rect,
        "frameCount": len(rows),
        "pairedActivityFrames": paired,
        "spareLockFrames": locks,
        "spareCorrection": corrected,
        "median": float(np.median(frac)),
        "medianRawWidth": float(np.median(size)),
        "region": sel,
        "useDetector": int((best[:, 4] < 2).sum()),
    }


def save_frames(result):
    digest = hashlib.sha256()
    with (root / "follow.rgba").open("wb") as fp:
        for i, (im, (x, y, a)) in enumerate(zip(stream(a0, z0), result["boxes"]), a0):
            frame = cv.resize(
                im[y : y + a, x : x + a], (NET, NET), interpolation=cv.INTER_LINEAR
            )
            raw = cv.cvtColor(frame, cv.COLOR_BGR2RGBA).tobytes()
            if preview_due():
                preview_four(frame, i)
            fp.write(raw)
            digest.update(raw)
    result["sha256"] = digest.hexdigest()


def choose_region(prior):
    try:
        area = region(prior)
    except ValueError:
        area = active_region(None, config, W, H)
        if area is None:
            raise
    else:
        area = active_region(area, config, W, H)
    return area


def locate(lanes):
    with ThreadPoolExecutor(max_workers=lanes) as pool:
        prior = np.asarray(list(ordered(pool, whole, lanes)))
        area = choose_region(prior)
        found = []
        for options in ordered(pool, lambda im: detect(im, area["area"]), lanes, {**area, "prior": prior}):
            found.append([[round(x, 5) for x in row] for row in options])
    data = {"area": area, "prior": prior.tolist(), "found": found}
    if engine == "ort":
        import onnxruntime as ort

        data["backend"] = {"name": engine, "version": ort.__version__}
    tmp = root / "positions.part"
    tmp.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    tmp.replace(root / "positions.json")


def follow(*, lock=True):
    positions = json.loads((root / "positions.json").read_bytes())
    result = choose(positions["area"], positions["prior"], positions["found"], lock=lock)
    if not lock:
        result["independentMotion"] = True
    save_frames(result)
    (root / "boxes.json").write_text(json.dumps(result, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    video = Path(sys.argv[1]).resolve(strict=True)
    root = Path(sys.argv[2]).resolve(strict=True)
    config = json.loads((root / "selection.json").read_bytes())
    W, H = config["display"]
    a0, z0 = config["first"], config["last"]
    if min(W, H) < 64 or not 75 <= z0 - a0 <= 2400:
        raise ValueError("Unsupported clip dimensions or duration")
    if sys.argv[3] == "locate":
        locate(max(1, min(4, int(sys.argv[4]))))
    elif sys.argv[3] == "recrop":
        # Reuse the exact source clock and decoder for a different field of view.
        file = root / "boxes.json"
        result = json.loads(file.read_bytes())
        if (result["size"] != NET or result["a"] != a0 or result["z"] != z0
                or len(result["boxes"]) != z0 - a0
                or any(x < 0 or y < 0 or a < 4 or x+a > W or y+a > H
                       for x, y, a in result["boxes"])):
            raise ValueError("Unaligned follow crop")
        save_frames(result)
        file.write_text(json.dumps(result, separators=(",", ":")) + "\n")
    else:
        follow(lock=sys.argv[3] != "motion")
