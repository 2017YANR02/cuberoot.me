"""Conservative 4x4 context stream filter. Inputs must match the original overview pass."""
from __future__ import annotations

import argparse
from contextlib import contextmanager
import hashlib
import json
import math
import os
from pathlib import Path
import struct
import subprocess
import sys
import tempfile
import time

for key in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "VECLIB_MAXIMUM_THREADS",
            "BLIS_NUM_THREADS", "MKL_NUM_THREADS", "OPENCV_FOR_THREADS_NUM"):
    os.environ[key] = "1"

import cv2 as cv
import numpy as np
from sticker_mask import StickerMask, MODEL_SHA256

cv.setNumThreads(1)
cv.ocl.setUseOpenCL(False)


def require(ok, message):
    if not ok:
        raise ValueError(message)


def read_exact(stream, length):
    data = stream.read(length)
    require(len(data) == length, "Truncated video or observation stream")
    return data


def positive_round(number):
    return math.floor(number + .5)


def source_filter(config, width, height):
    # Same half-up rounding of both endpoints as source-crop.ts and observe.mjs.
    w, h = config["display"]
    require(all(type(z) is int and z > 0 for z in (w, h)), "Invalid source dimensions")
    crop = config.get("crop") or {"x": 0, "y": 0, "width": 1, "height": 1}
    require(all(math.isfinite(crop[k]) for k in ("x", "y", "width", "height")), "Invalid crop")

    def endpoint(length, origin, extent):
        extent = min(1, max(.01, extent))
        origin = max(0, min(origin, 1 - extent))
        start = min(length - 1, positive_round(origin * length))
        end = min(length, max(start + 1, positive_round((origin + extent) * length)))
        return start, end - start

    x, a = endpoint(w, crop["x"], crop["width"])
    y, b = endpoint(h, crop["y"], crop["height"])
    scale = min(1, 384 / max(a, b))
    expected = max(1, positive_round(a * scale)), max(1, positive_round(b * scale))
    require(expected == (width, height), "Video crop disagrees with context dimensions")
    return f"crop={a}:{b}:{x}:{y}:exact=1,scale={width}:{height}:flags=bilinear,format=rgba"


def decode(path, first, count, filters):
    return subprocess.Popen([
        "ffmpeg", "-nostdin", "-v", "error", "-xerror", "-threads", "1",
        "-filter_threads", "1", "-ss", str(first / 25), "-i", str(path),
        "-map", "0:v:0", "-an", "-sn", "-dn", "-vf", filters,
        "-frames:v", str(count), "-fps_mode", "passthrough", "-c:v", "rawvideo",
        "-threads", "1", "-pix_fmt", "rgba", "-f", "rawvideo", "pipe:1",
    ], stdin=subprocess.DEVNULL, stdout=subprocess.PIPE)


@contextmanager
def pixels(video, first, count, filters):
    child = decode(video, first, count, filters)
    try:
        yield child.stdout
        require(not child.stdout.read(1) and child.wait() == 0, "Video decoder failed")
    finally:
        if child.poll() is None:
            child.kill()
            child.wait()
        child.stdout.close()


def filter_batch(net, pixels, inks):
    # The locator's square can round to an adjacent integer. For rectangular
    # full views center the visible image in a square, then undo the padding.
    h, w = pixels.shape[1:3]
    if abs(w - h) <= 1:
        return net.batch(pixels, inks)
    side = max(w, h)
    x, y = (side - w) // 2, (side - h) // 2
    valid = np.s_[:, y:y + h, x:x + w]
    padded = np.full((len(inks), side, side, 3), 48, dtype=np.uint8)
    grades = np.full((len(inks), side, side), 15, dtype=np.uint8)
    padded[valid] = pixels[..., :3]
    grades[valid] = inks
    return np.stack(net.batch(padded, grades))[valid]


def stream(video, config, source, target, expected, *, frames=pixels):
    first, last, tick = config["first"], config["last"], config["tick"]
    require(type(first) is int and type(last) is int and 0 <= first < last,
            "Invalid frame interval")
    require(math.isfinite(tick) and tick > 0, "Invalid source timebase")
    count = last - first
    require(38 <= count <= 2400 and config.get("frames", count) == count, "Incorrect frame count")
    head = read_exact(source, 16)
    n, fw, fh, side = struct.unpack("<4f", head)
    require(n == count and 16 <= fw <= 384 and 16 <= fh <= 384 and 15 < side <= 768,
            "Invalid clip geometry")
    w, h = int(fw), int(fh)
    require((w, h) == (fw, fh), "Nonintegral frame size")
    filters = source_filter(config, w, h)
    stride = w * h
    net = StickerMask()
    before, after, decoded = (hashlib.sha256() for _ in range(3))
    before.update(head)
    after.update(head)
    target.write(head)
    changed = 0
    with frames(video, first, count, filters) as images:
        for start in range(0, count, 16):
            batch = min(16, count - start)
            raw = read_exact(images, batch * stride * 4)
            rgba = np.frombuffer(raw, np.uint8).reshape(batch, h, w, 4)
            items, inks = [], []
            for j in range(batch):
                time_s = positive_round((first + start + j) / 25 / tick) * tick
                decoded.update(struct.pack("<d", time_s))
                decoded.update(rgba[j])
                meta = read_exact(source, 32)
                frame = struct.unpack("<8f", meta)
                views = int(frame[7])
                require(all(math.isfinite(x) for x in frame) and abs(time_s - frame[0]) < .0001
                        and frame[7] == views and 0 <= views < 200, "Invalid frame header or clock")
                prefix = meta + read_exact(source, 52 * views)
                ink = read_exact(source, stride)
                light = read_exact(source, stride)
                if expected is None:
                    # When no sidecar exists, still ensure RGB and ink are frame-aligned.
                    r, g, b = rgba[j, :, :, :3].astype(np.uint16).transpose(2, 0, 1)
                    light_check = ((77 * r + 150 * g + 29 * b) >> 8).astype(np.uint8)
                    require(light_check.tobytes() == light, "Video and context luminance disagree")
                before.update(prefix)
                before.update(ink)
                before.update(light)
                items.append((prefix, light))
                inks.append(np.frombuffer(ink, np.uint8).reshape(h, w))
            filtered = filter_batch(net, rgba, inks)
            for ink, updated, (prefix, light) in zip(inks, filtered, items, strict=True):
                changed += int(np.count_nonzero(ink != updated))
                for part in (prefix, updated.tobytes(), light):
                    target.write(part)
                    after.update(part)
        require(not source.read(1), "Unexpected trailing data")
    if expected is not None:
        require(expected["hash"] == before.hexdigest(), "Input context SHA256 mismatch")
        require(expected["pixels"] == decoded.hexdigest(), "Timed RGBA SHA256 mismatch")
    return dict(frames=count, w=w, h=h, typical=side, pixels=decoded.hexdigest(),
                inputHash=before.hexdigest(), hash=after.hexdigest(), changed=changed,
                model=MODEL_SHA256, sourceCheck="sha256" if expected else "luminance")


def process(video, selection, context, output):
    start = time.monotonic()
    video, selection, context = (p.resolve(strict=True) for p in (video, selection, context))
    require(all(p.is_file() for p in (video, selection, context)), "A regular file is required")
    require(not os.path.lexists(output), "Output exists. Choose a new path")
    output = output.parent.resolve(strict=True) / output.name
    config = json.loads(selection.read_bytes())
    sidecar = context.with_suffix(".json")
    expected = json.loads(sidecar.read_bytes()) if sidecar.is_file() else None
    # Publish the completed file using an exclusive directory entry. No rename
    # or write ever replaces the original observation or an existing output.
    with context.open("rb") as source, tempfile.NamedTemporaryFile(
        mode="wb", prefix=".four-context-", suffix=".part", dir=output.parent
    ) as temp:
        result = stream(video, config, source, temp, expected)
        temp.flush()
        require(temp.tell() == context.stat().st_size, "Observation length changed")
        os.link(temp.name, output)
    result["seconds"] = time.monotonic() - start
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("video", "selection", "context", "output"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    try:
        result = process(args.video, args.selection, args.context, args.output)
    except (OSError, ValueError, KeyError, TypeError, OverflowError, cv.error, struct.error) as exc:
        print(f"4x4 context filtering failed: {exc}", file=sys.stderr)
        return 1
    print(json.dumps(result, separators=(",", ":")))
    return 0


if __name__ == "__main__":
    sys.exit(main())
