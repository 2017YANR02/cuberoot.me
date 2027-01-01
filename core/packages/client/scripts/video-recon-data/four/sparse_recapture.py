"""Fill tracking gaps and classify the stabilized moving crops."""
import hashlib
import json

import numpy as np

from browser import bgr
import steady
from sticker_mask import StickerMask, network_ink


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
    stride = 256 * 256 * 4
    for i in range(0, count, 16):
        n = min(16, count - i)
        raw = bytes(get(i * stride, n * stride).to_py())
        digest.update(raw)
        frames = np.frombuffer(raw, np.uint8).reshape(n, 256, 256, 4)
        for score in net.scores(frames):
            append(memoryview(network_ink(score)))
    return digest.hexdigest()
