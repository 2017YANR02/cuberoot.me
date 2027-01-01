"""Optional views from the same presented frames. Only I/O differs from the CLI."""
from contextlib import contextmanager, nullcontext
import hashlib
import json

import numpy as np

from browser import bgr
import filter_context
import focus_context
from filter_context import require
from refine_opening import refine_views
import steady
from sticker_mask import StickerMask, network_ink


class Reader:
    """Seekable view of immutable browser blocks, without duplicating the clip."""

    def __init__(self, get):
        self.get = get
        self.offset = 0

    def read(self, length):
        data = bytes(self.get(self.offset, length).to_py())
        self.offset += len(data)
        return data

    def seek(self, offset, whence=0):
        self.offset = offset + (self.offset if whence == 1 else 0)

    def open(self, mode):
        require(mode == 'rb', "Read-only observation")
        return nullcontext(self)

    def digest(self):
        digest = hashlib.sha256()
        while data := self.read(4 * 1024 ** 2):
            digest.update(data)
        return digest.hexdigest()


class Writer:
    def __init__(self, append):
        self.append = append

    def write(self, data):
        self.append(memoryview(data))


@contextmanager
def images(get, first, count, _filters):
    # The optional refinement pass reads just the opening frames.
    source = Reader(get)
    stride = int(get.stride)
    source.seek(first * stride)
    yield source
    require(source.offset == (first + count) * stride, "Missing overview frames")


def crops(source, _index, _cfg, boxes, digest):
    raw = filter_context.read_exact(source, len(boxes) * 256 * 256 * 4)
    digest.update(raw)
    return np.frombuffer(raw, np.uint8).reshape(len(boxes), 256, 256, 4)


def context(mode, cfg, info, expected, original, prior, rgb, zoom, append):
    cfg, info = json.loads(cfg), json.loads(info)
    if mode == 'conservative':
        # No timed-RGBA sidecar is stored by the browser. The native reader
        # then checks luminance and the full context digest independently.
        result = filter_context.stream(rgb, cfg, Reader(original), Writer(append), None, frames=images)
    else:
        if mode == 'focused':
            info["sha256"] = Reader(zoom).digest()

        @contextmanager
        def sources(operation, get, selection, filters, count):
            if operation == 'components':
                yield None, None
                return
            with images(get, selection['first'], count, filters) as source:
                yield source, Reader(zoom) if operation == 'focused' else None

        result = focus_context.stream(mode, rgb, cfg, info, Reader(original), Reader(prior),
                                      Writer(append), json.loads(expected), frames=sources, closeups=crops)
    return json.dumps(result)


def refine(cfg, shape, filtered, anchor, rgb):
    mesh = np.array([[float(x) for x in row.split()] for row in shape.splitlines()[:96]])
    return json.dumps(refine_views(rgb, json.loads(cfg), mesh, Reader(filtered), anchor.split(), frames=images))


class Steady:
    """Request full-resolution frames only for gaps between reliable detections."""

    def __init__(self, cfg, info):
        selection = json.loads(cfg)
        self.display = selection['display']
        self.pending = steady.track(selection, json.loads(info))

    def next(self, pixels=None):
        try:
            frame = bgr(pixels, *self.display) if pixels is not None else None
            return int(self.pending.send(frame))
        except StopIteration as done:
            self.result = done.value
            return -1

    def finish(self):
        return json.dumps(self.result)


def colours(get, count, append):
    net = StickerMask()
    digest = hashlib.sha256()
    source = Reader(get)
    target = Writer(append)
    for i in range(0, count, 16):
        frames = crops(source, i, None, range(min(16, count - i)), digest)
        for score in net.scores(frames):
            target.write(network_ink(score))
    return digest.hexdigest()
