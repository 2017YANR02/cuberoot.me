"""4x4 video evidence from a moving crop. No puzzle state or move inputs."""
from __future__ import annotations

import argparse
from contextlib import contextmanager
import hashlib
import json
import math
import os
from pathlib import Path
import re
import struct
import sys
import tempfile
import time

from filter_context import decode, positive_round, read_exact, require, source_filter
from sticker_mask import StickerMask, MODEL_SHA256, network_ink
from tint import rectangle, tint
import cv2 as cv
import numpy as np


def read_record(stream, expected):
    raw = read_exact(stream, 32)
    fields = struct.unpack('<8f', raw)
    poses = fields[-1]
    require(all(map(math.isfinite, fields)) and abs(fields[0] - expected) < .0001
            and poses.is_integer() and 0 <= poses < 200, "Invalid frame metadata")
    return raw + read_exact(stream, 52 * int(poses))


class RemoveStationary:
    """Estimate stationary coloured objects from a sparse sample of the clip."""

    def __init__(self, source, clocks, boxes, xx, yy, typical):
        w, h, count = len(xx), len(yy), len(boxes)
        area = w * h
        sample = set(np.rint(np.linspace(0, count - 1, min(count, 64))).astype(int))
        votes = np.zeros((6, h, w), np.uint8)
        off = np.zeros((h, w), np.uint8)
        levels = []
        for i, (x, y, side) in enumerate(boxes):
            read_record(source, clocks[i])
            if i not in sample:
                source.seek(2 * area, 1)
                continue
            ink = np.frombuffer(read_exact(source, area), np.uint8).reshape(h, w) & 15
            levels.append(np.frombuffer(read_exact(source, area), np.uint8).reshape(h, w))
            off += ((xx < x) | (xx >= x + side))[None, :] | ((yy < y) | (yy >= y + side))[:, None]
            for colour in range(6):
                votes[colour] += ink == colour
        require(not source.read(1), "Unexpected trailing data in conservative view")
        source.seek(16)
        stable = (votes.max(axis=0) >= math.ceil(len(sample) * 2 / 3)) & (off >= math.ceil(len(sample) / 3))
        self.background = np.where(stable, votes.argmax(axis=0), 255).astype(np.uint8)
        self.light = np.rint(np.median(np.stack(levels), axis=0)).astype(np.uint8)
        self.area = typical ** 2 / 16
        self.anchors = {
            colour: self.background == colour for colour in range(1, 6)
            if np.count_nonzero(self.background == colour) >= self.area / 4
        }

    def __call__(self, ink, light):
        hues = ink & 15
        reject = (hues == self.background) & (cv.absdiff(light, self.light) <= 24)
        for colour, anchor in self.anchors.items():
            count, labels, stats, _ = cv.connectedComponentsWithStats(
                (hues == colour).astype(np.uint8), connectivity=4
            )
            hits = np.bincount(labels[anchor], minlength=count)
            erase = (hits >= self.area / 4) & (stats[:, 4] >= self.area)
            erase[0] = False
            if erase.any():
                reject |= erase[labels]
        return np.where(reject, 15, ink).astype(np.uint8)


def projected_ink(scores, frame, original, box, xx, yy, filtered):
    """Use moving-view network colour only near independently observed chroma."""
    x, y, side = box
    network = network_ink(scores)
    ink = cv.resize(network, (256, 256), interpolation=cv.INTER_NEAREST_EXACT)
    u = np.floor((xx - x) * 256 / side).astype(int)
    v = np.floor((yy - y) * 256 / side).astype(int)
    in_view = ((u >= 0) & (u < 256))[None, :] & ((v >= 0) & (v < 256))[:, None]
    cue = ink[np.clip(v, 0, 255)[:, None], np.clip(u, 0, 255)[None, :]]
    inside = (((xx - (x + side / 2)) ** 2)[None, :]
              + ((yy - (y + side / 2)) ** 2)[:, None]) < (.395 * side) ** 2
    hue, sat, value = cv.split(cv.cvtColor(frame[:, :, :3], cv.COLOR_RGB2HSV))
    colour = (
        ((hue >= 7) & (hue <= 17) & (sat >= 170) & (value >= 176))
        | (((hue <= 5) | (hue >= 170)) & (sat >= 143) & (value >= 113))
        | ((hue >= 50) & (hue <= 85) & (sat >= 120) & (value >= 98))
        | ((hue >= 20) & (hue <= 40) & (sat >= 142) & (value >= 158))
        | ((hue >= 91) & (hue <= 131) & (sat >= 125) & (value >= 75))
    )
    # Never revive a known background object by applying saturation recovery
    # to a pixel explicitly rejected by the conservative or stationary filter.
    base = filtered & 15
    chroma = ((base >= 1) & (base <= 5)) | (colour & inside & (base == 15) & ((original & 15) == 15))
    active = cv.dilate(chroma.astype(np.uint8), np.ones((15, 15), np.uint8)) != 0
    accept = in_view & active & ((cue & 15) < 6)
    return np.where(base == 14, filtered, np.where(accept, cue, 15)).astype(np.uint8)


@contextmanager
def sources(mode, video, config, filters, count):
    child = cap = None
    try:
        if mode != 'components':
            child = decode(video, config['first'], count, filters)
        if mode == 'focused':
            cap = cv.VideoCapture(str(video), cv.CAP_FFMPEG, [cv.CAP_PROP_N_THREADS, 1])
            require(cap.isOpened() and abs(cap.get(cv.CAP_PROP_FPS) - 25) < .001,
                    "Expected the original working video")
            if config['first']:
                require(cap.set(cv.CAP_PROP_POS_FRAMES, config['first']), "Failed to seek video")
        yield child.stdout if child is not None else None, cap
        if child is not None:
            require(not child.stdout.read(1) and child.wait() == 0, "RGB decode failed")
    finally:
        if cap is not None:
            cap.release()
        if child is not None:
            if child.poll() is None:
                child.kill()
                child.wait()
            child.stdout.close()


def moving_crops(cap, index, config, boxes, digest):
    frames = []
    for j, (x, y, side) in enumerate(boxes):
        ok, bgr = cap.read()
        require(ok and round(cap.get(cv.CAP_PROP_POS_FRAMES)) == config['first'] + index + j + 1
                and list(bgr.shape[:2][::-1]) == config['display'], "Follow frame unavailable")
        crop = cv.resize(bgr[y:y + side, x:x + side], (256, 256), interpolation=cv.INTER_LINEAR)
        rgba = cv.cvtColor(crop, cv.COLOR_BGR2RGBA)
        digest.update(rgba)
        frames.append(rgba)
    return frames


def stream(mode, video, cfg, box_info, source, filtered, target, expected, *,
           frames=sources, closeups=moving_crops):
    first, last, tick = cfg['first'], cfg['last'], cfg['tick']
    count = last - first
    require(type(first) is int and type(last) is int and 0 <= first < last
            and math.isfinite(tick) and tick > 0, "Invalid working video interval")
    require(38 <= count <= 2400 and cfg.get('frames', count) == count
            and (box_info['a'], box_info['z'], box_info['fps'], box_info['size']) == (first, last, 25, 256),
            "Follow and context intervals differ")
    boxes = box_info['boxes']
    require(len(boxes) == count, "Missing tracking boxes")
    dw, dh = cfg['display']
    for x, y, edge in boxes:
        require(all(type(z) is int for z in (x, y, edge)) and edge >= 8
                and 0 <= x <= dw - edge and 0 <= y <= dh - edge, "Invalid tracking box")
    header = read_exact(source, 16)
    require(read_exact(filtered, 16) == header, "Wrong conservative input")
    n, fw, fh, typical = struct.unpack('<4f', header)
    w, h = int(fw), int(fh)
    require(n == count and (w, h) == (fw, fh) and 16 <= min(w, h) <= max(w, h) <= 384
            and 15 < typical <= 768, "Invalid clip geometry")
    filters = source_filter(cfg, w, h)
    a, b, x, y = map(int, re.match(r'crop=(\d+):(\d+):(\d+):(\d+):', filters).groups())
    xx = (np.arange(w) + .5) * a / w + x
    yy = (np.arange(h) + .5) * b / h + y
    clocks = [positive_round((first + i) / 25 / tick) * tick for i in range(count)]
    background = RemoveStationary(filtered, clocks, boxes, xx, yy, expected['typical'])
    net = StickerMask() if mode != 'components' else None
    target.write(header)
    before, prior, after = (hashlib.sha256(header) for _ in range(3))
    decoded, close = hashlib.sha256(), hashlib.sha256()
    changed = 0
    area = h * w
    with frames(mode, video, cfg, filters, count) as (pixels, cap):
        for block in range(0, count, 16):
            batch = min(count - block, 16)
            batch_boxes = boxes[block:block + batch]
            if pixels is not None:
                raw = read_exact(pixels, batch * area * 4)
                images = np.frombuffer(raw, np.uint8).reshape(batch, h, w, 4)
                inputs = closeups(cap, block, cfg, batch_boxes, close) if cap is not None else images
                scores = net.scores(inputs)
            for j, box in enumerate(batch_boxes):
                i = block + j
                record = read_record(source, clocks[i])
                require(read_exact(filtered, len(record)) == record, "Mismatched camera or timestamp")
                original = np.frombuffer(read_exact(source, area), np.uint8).reshape(h, w)
                ink = np.frombuffer(read_exact(filtered, area), np.uint8).reshape(h, w)
                light = np.frombuffer(read_exact(source, area), np.uint8).reshape(h, w)
                require(read_exact(filtered, area) == light.tobytes(), "Different source luminance")
                for digest, item in ((before, original), (prior, ink)):
                    digest.update(record)
                    digest.update(item)
                    digest.update(light)
                result = ink if mode == 'warm' else background(ink, light)
                if pixels is not None:
                    decoded.update(struct.pack('<d', clocks[i]))
                    decoded.update(images[j])
                if mode == 'focused':
                    result = projected_ink(scores[j], images[j], original, box, xx, yy, result)
                elif mode in ('tint', 'warm'):
                    confidence = scores[j, :, :, 1] + scores[j, :, :, 4]
                    result = tint(images[j], result, rectangle(box, cfg, w, h), confidence)
                require(not np.any(((original & 15) == 14) & (original != result)), "Seam changed")
                changed += int(np.count_nonzero(original != result))
                for item in (record, result, light):
                    after.update(item)
                    target.write(item)
    require(not source.read(1) and not filtered.read(1), "Unexpected trailing data")
    require(before.hexdigest() == expected['hash'], "Wrong input context SHA256")
    if mode != 'components':
        require(decoded.hexdigest() == expected['pixels'], "Wrong timestamped context RGBA SHA256")
    if mode == 'focused':
        require(close.hexdigest() == box_info['sha256'], "Wrong moving crop RGBA SHA256")
    return dict(mode=mode, frames=count, w=w, h=h, typical=typical, changed=changed,
                inputHash=before.hexdigest(), conservativeHash=prior.hexdigest(),
                hash=after.hexdigest(), pixels=expected['pixels'], model=MODEL_SHA256)


def process(mode, video, selection, boxes, original, conservative, output):
    started = time.monotonic()
    require(mode in ('focused', 'components', 'tint', 'warm'), "Unknown filter")
    require(not os.path.lexists(output), "Output already exists")
    files = [p.resolve(strict=True) for p in (video, selection, boxes, original, conservative)]
    require(all(p.is_file() for p in files), "Expected regular input files")
    video, selection, boxes, original, conservative = files
    side = original.with_suffix('.json')
    expected = json.loads(side.read_bytes())
    cfg = json.loads(selection.read_bytes())
    info = json.loads(boxes.read_bytes())
    with original.open('rb') as source, conservative.open('rb') as filtered, tempfile.NamedTemporaryFile(
        mode='wb', prefix='.four-view-', suffix='.part', dir=output.parent
    ) as temp:
        result = stream(mode, video, cfg, info, source, filtered, temp, expected)
        side = conservative.with_suffix('.json')
        if side.is_file():
            require(result['conservativeHash'] == json.loads(side.read_bytes())['hash'],
                    "Conservative input hash mismatch")
        temp.flush()
        require(temp.tell() == original.stat().st_size, "Observation size changed")
        os.link(temp.name, output)
    result['seconds'] = time.monotonic() - started
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode', choices=['components', 'tint', 'focused', 'warm'])
    for name in ('video', 'selection', 'boxes', 'original', 'conservative', 'output'):
        parser.add_argument(name, type=Path)
    try:
        report = process(**vars(parser.parse_args()))
        print(json.dumps(report, separators=(',', ':'), allow_nan=False))
    except (OSError, ValueError, KeyError, TypeError, ArithmeticError, cv.error, struct.error) as exc:
        print(f'4x4 evidence failed: {exc}', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
