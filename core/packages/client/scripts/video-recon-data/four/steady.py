"""Build a moving close-up from unlabelled video and the automatic detector.

Only the confidence-qualified locations are fixed points. Forward/backward
optical flow helps recover the object's centre between them. The temporary
directory belongs exclusively to the caller, which verifies the pixel hash.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import time

import os

for key in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "VECLIB_MAXIMUM_THREADS",
            "BLIS_NUM_THREADS", "MKL_NUM_THREADS", "OPENCV_FOR_THREADS_NUM"):
    os.environ[key] = "1"

import cv2 as cv
import numpy as np
from sticker_mask import MODEL_SHA256, StickerMask, network_ink


cv.setNumThreads(1)
cv.ocl.setUseOpenCL(False)


def require(ok, message):
    if not ok:
        raise ValueError(message)


def flow_delta(prev, cur, center, unit):
    offset = np.rint(np.clip(center - unit * 1.5, 0,
                            np.maximum(0, np.array(prev.shape[::-1]) - unit * 3))).astype(int)
    x, y = offset
    rect = np.s_[y:y + round(unit * 3), x:x + round(unit * 3)]
    before, after = prev[rect], cur[rect]
    mask = np.zeros_like(before)
    cv.circle(mask, np.rint(center - offset).astype(int), round(unit * .45), 255, -1)
    key = cv.goodFeaturesToTrack(before, 60, .002, 3, mask=mask, blockSize=5)
    if key is None or len(key) < 4:
        return None
    opts = dict(winSize=(21, 21), maxLevel=2,
                criteria=(cv.TERM_CRITERIA_COUNT | cv.TERM_CRITERIA_EPS, 14, .04))
    shifted, ok, err = cv.calcOpticalFlowPyrLK(before, after, key, None, **opts)
    reverse, good, res = cv.calcOpticalFlowPyrLK(after, before, shifted, None, **opts)
    use = ((ok.ravel() != 0) & (good.ravel() != 0) & (err.ravel() < 36) &
           (res.ravel() < 36) & (np.linalg.norm((reverse - key)[:, 0], axis=1) < 1.8))
    if use.sum() < 4:
        return None
    delta = np.median((shifted - key)[use, 0], axis=0)
    if np.linalg.norm(delta) <= .63 * unit:
        return delta


def bridge(gray, path, first, last, unit):
    # Limit drift by tracking independently from the two measured endpoints.
    forward, backward = path[first].copy(), path[last].copy()
    predictions = {}
    accepted = 0
    for k in range(first + 1, last):
        shift = flow_delta(gray[k - 1], gray[k], forward, unit)
        forward += shift if shift is not None else path[k] - path[k - 1]
        predictions[k] = forward.copy()
    for k in reversed(range(first + 1, last)):
        shift = flow_delta(gray[k + 1], gray[k], backward, unit)
        backward += shift if shift is not None else path[k] - path[k + 1]
        alpha = (k - first) / (last - first)
        rough = (1 - alpha) * predictions[k] + alpha * backward
        if np.linalg.norm(rough - path[k]) < unit * 1.1:
            path[k] = .86 * rough + .14 * path[k]
            accepted += 1
    return accepted


def decode(video, first, count, display):
    stream = cv.VideoCapture(str(video), cv.CAP_FFMPEG, [cv.CAP_PROP_N_THREADS, 1])
    try:
        require(stream.isOpened(), "Could not open input video")
        require(abs(stream.get(cv.CAP_PROP_FPS) - 25) < .01, "Invalid clip geometry")
        if first:
            require(stream.set(cv.CAP_PROP_POS_FRAMES, first), "Could not seek to first image")
        for _ in range(count):
            ok, frame = stream.read()
            require(ok and frame.shape[:2] == tuple(display[::-1]), "Invalid clip geometry")
            yield frame
    finally:
        stream.release()


def stabilize(positions, unit, trusted):
    """Request only the frames needed to bridge detection gaps."""
    index = np.arange(len(positions))
    path = np.stack([np.interp(index, trusted, positions[trusted, j]) for j in (0, 1)], axis=1)
    gaps = iter((a, b) for a, b in zip(trusted, trusted[1:]) if 1 < b - a <= 40)
    gap = next(gaps, None)
    accepted, gray = 0, {}
    if gap is not None:
        for k in range(gap[0], len(positions)):
            if k < gap[0]:
                continue
            gray[k] = cv.cvtColor((yield k), cv.COLOR_BGR2GRAY)
            if k != gap[1]:
                continue
            accepted += bridge(gray, path, *gap, unit)
            gap = next(gaps, None)
            if gap is None:
                break
            # When two gaps share an endpoint keep that one image.
            gray = {k: gray[k]} if gap[0] == k else {}
    return path, accepted


def closeups(out, images, boxes):
    pixels = hashlib.sha256()
    net = StickerMask()
    with (out / "crop.rgba").open("xb") as target, (out / "network.ink").open("xb") as evidence:
        frames = []
        for k, (image, (x, y, side)) in enumerate(zip(images, boxes, strict=True)):
            scaled = cv.resize(image[y:y + side, x:x + side], (256, 256), interpolation=cv.INTER_LINEAR)
            rgba = cv.cvtColor(scaled, cv.COLOR_BGR2RGBA)
            pixels.update(rgba)
            target.write(rgba)
            frames.append(rgba)
            if len(frames) == 16 or k + 1 == len(boxes):
                for score in net.scores(frames):
                    evidence.write(network_ink(score))
                frames.clear()
    return pixels.hexdigest()


def track(cfg, raw):
    first, count = cfg["first"], cfg["last"] - cfg["first"]
    display = np.array(cfg["display"])
    rows = np.asarray(raw["measured"], float)
    require(type(first) is int and type(count) is int and first >= 0 and 38 <= count <= 2400 and
            raw["a"] == first and raw["z"] == cfg["last"] and raw["frameCount"] == count and
            raw["fps"] == 25 and rows.ndim == 2 and rows.shape[0] == count and rows.shape[1] >= 5 and
            np.isfinite(rows).all() and display.shape == (2,) and display.min() >= 8,
            "Invalid clip geometry")
    good = (rows[:, 4] < 2) & (rows[:, 3] >= .16) & (rows[:, 2] >= 4)
    trusted = np.flatnonzero(good)
    if len(trusted) < count * .12:
        return dict(skipped="insufficient detector support", frames=count, trusted=len(trusted))
    unit = float(np.median(rows[good, 2]))
    side = max(8, min(int(display.min()), 2 * round(1.8 * unit / 2)))
    path, accepted = yield from stabilize(rows[:, :2], unit, trusted)
    xy = np.rint(np.clip(path - side / 2, 0, display - side)).astype(int)
    crops = np.c_[xy, np.full(count, side)]
    corrected = rows.copy()
    corrected[:, :2] = path
    corrected[~good, 2] = np.interp(np.flatnonzero(~good), trusted, rows[good, 2])
    report = dict(frames=count, trusted=len(trusted), blended=accepted, side=side, model=MODEL_SHA256)
    result = {**raw, "size": 256, "boxes": crops.tolist(), "measured": np.round(corrected, 4).tolist()}
    return dict(report=report, clip=result)


def run(video, selection, boxes, out):
    start = time.monotonic()
    require(all(p.is_file() for p in (video, selection, boxes)), "Expected regular input files")
    require(out.is_dir() and not any(out.iterdir()), "Expected an empty working directory")
    cfg, raw = (json.loads(p.read_bytes()) for p in (selection, boxes))
    pending = track(cfg, raw)
    first, count = cfg["first"], cfg["last"] - cfg["first"]
    display = np.array(cfg["display"])
    images = decode(video, first, count, display)
    try:
        wanted = next(pending)
        for k, image in enumerate(images):
            if k == wanted:
                wanted = pending.send(image)
        raise ValueError("Missing flow images")
    except StopIteration as done:
        tracked = done.value
    finally:
        images.close()
    if "skipped" in tracked:
        return tracked
    result = tracked["clip"]
    crops = result["boxes"]
    digest = closeups(out, decode(video, first, count, display), crops)
    result["sha256"] = digest
    for name, value in (("boxes", result), ("selection", cfg)):
        with (out / (name + ".json")).open("x") as stream:
            json.dump(value, stream, allow_nan=False)
    return dict(**tracked["report"], pixels=digest, seconds=round(time.monotonic() - start, 3))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("video", "selection", "boxes", "out"):
        parser.add_argument(name, type=Path)
    print(json.dumps(run(**vars(parser.parse_args()))))
