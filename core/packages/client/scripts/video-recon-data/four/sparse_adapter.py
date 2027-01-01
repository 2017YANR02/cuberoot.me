"""Two asynchronous ONNX passes sharing the four-layer reader's measurements."""
import io
import json

import numpy as np

from browser import bgr, resizer
import follow


class Survey:
    def __init__(self, selection, context, linear=None):
        self.resize = resizer(linear)
        follow.config = json.loads(selection)
        follow.W, follow.H = follow.config["display"]
        follow.a0, follow.z0 = follow.config["first"], follow.config["last"]
        self.pending = {}
        self.prior, self.rows, self.samples = [], [], []
        self.region = None
        self.poses = follow.additional(follow.config["crop"], io.BytesIO(context.to_py()))

    def tensor(self, index, pixels):
        image = bgr(pixels, follow.W, follow.H)
        if self.region is None:
            padded, padding = follow.whole_input(image)
            self.pending[index] = padding
        else:
            padded, transform = follow.detector_input(image, self.region["area"], self.resize)
            # Keep only the pictures currently being inferred. Processing the
            # same frame immediately avoids a third full-resolution decode.
            self.pending[index] = transform, image
        return follow.detector_tensor(padded)

    def receive(self, index, values):
        raw = np.frombuffer(values.to_py(), np.float32).reshape(5, -1)
        pending = self.pending.pop(index)
        if self.region is None:
            assert index == len(self.prior)
            self.prior.append(follow.whole_box(raw, pending))
        else:
            assert index == len(self.rows)
            transform, image = pending
            boxes = follow.detector_boxes(raw, transform)
            group = [[round(x, 5) for x in row] for row in boxes]
            follow.measure_frame(
                self.region, self.prior, self.rows, self.samples, image, group, next(self.poses),
                lock=not follow.config.get("independentMotion", False),
            )

    def select(self):
        assert not self.pending and len(self.prior) == follow.z0 - follow.a0
        if self.region is None:
            self.region = follow.choose_region(np.asarray(self.prior))
        else:
            assert len(self.rows) == len(self.prior)
            self.poses.close()

    def finish(self):
        return json.dumps(follow.choose_track(self.region, self.rows, self.samples))
