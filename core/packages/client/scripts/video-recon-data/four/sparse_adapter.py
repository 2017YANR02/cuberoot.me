"""Two asynchronous ONNX passes sharing the four-layer reader's measurements."""
import json

import numpy as np

from browser import bgr, resizer
import follow


class Survey:
    def __init__(self, selection, linear=None):
        self.resize = resizer(linear)
        follow.config = json.loads(selection)
        self.width, self.height = follow.config["display"]
        self.x, self.y, follow.W, follow.H = follow.config.get("sensor", [0, 0, self.width, self.height])
        self.cropped = "sensor" in follow.config
        follow.a0, follow.z0 = follow.config["first"], follow.config["last"]
        self.pending = {}
        self.prior, self.rows, self.samples = [], [], []
        self.region = None

    def inside(self, x, y):
        return self.x <= x < self.x + self.width and self.y <= y < self.y + self.height

    def tensor(self, index, pixels):
        image = bgr(pixels, follow.W, follow.H)
        if self.region is None:
            padded, padding = follow.whole_input(image)
            self.pending[index] = padding
        else:
            padded, transform = follow.detector_input(image, self.region["area"], self.resize)
            # Keep only the pictures currently being inferred. Processing the
            # same frame immediately avoids a third full-resolution decode.
            if self.cropped:
                # Only the detector needs camera context. All colour and motion
                # measurements are restricted to the selected pixels.
                gray = follow.config["exclusionGray"]
                image[:self.y] = image[self.y + self.height:] = gray
                image[:, :self.x] = image[:, self.x + self.width:] = gray
            self.pending[index] = transform, image
        return follow.detector_tensor(padded)

    def receive(self, index, values):
        raw = np.frombuffer(values.to_py(), np.float32).reshape(5, -1)
        pending = self.pending.pop(index)
        if self.cropped and self.region is not None:
            x, y, dx, dy, scale = pending[0]
            left, top = dx + (self.x - x) * scale, dy + (self.y - y) * scale
            inside = ((raw[0] >= left) & (raw[0] < left + self.width * scale) &
                      (raw[1] >= top) & (raw[1] < top + self.height * scale))
            raw = raw[:, inside]
        if self.region is None:
            assert index == len(self.prior)
            self.prior.append(follow.whole_box(raw, pending))
        else:
            assert index == len(self.rows)
            transform, image = pending
            boxes = follow.detector_boxes(raw, transform)
            group = [[round(x, 5) for x in row] for row in boxes]
            follow.measure_frame(self.region, self.prior, self.rows, self.samples, image, group)

    def select(self):
        assert not self.pending and len(self.prior) == follow.z0 - follow.a0
        if self.region is None:
            if self.cropped and follow.config.get("summary"):
                pilot = follow.config["summary"]
                sx, sy = self.width / pilot["width"], self.height / pilot["height"]
                pilot["center"] = {"x": self.x + pilot["center"]["x"] * sx, "y": self.y + pilot["center"]["y"] * sy}
                pilot["width"], pilot["height"] = follow.W, follow.H
                pilot["scale"] *= (sx + sy) * .5
            self.region = follow.choose_region(np.asarray(self.prior))
            if self.cropped:
                # The first pass estimates the camera scale. A competing cube
                # outside the selection must not seed the moving trajectory.
                center = self.region["center"]
                if not self.inside(center["x"], center["y"]):
                    self.region = follow.active_region(None, follow.config, follow.W, follow.H)
                    if self.region is None:
                        raise ValueError("No subject in selection")
                for row in self.prior:
                    if not self.inside(row[0], row[1]):
                        row[:] = [0] * 5
        else:
            assert len(self.rows) == len(self.prior)

    def finish(self):
        result = follow.choose_track(self.region, self.rows, self.samples)
        # Context stabilizes the detector region and the smoothed boxes only.
        # Restore selection-local indexing before sampling any turn pixels.
        if "selectedStart" in follow.config:
            start, count = follow.config["selectedStart"], follow.config["frames"]
            assert 0 <= start and start + count <= result["frameCount"]
            for key in ("boxes", "measured"):
                result[key] = result[key][start:start + count]
            result.update(a=0, z=count, frameCount=count)
        if self.cropped:
            for row in result["measured"]:
                row[0] -= self.x
                row[1] -= self.y
            for box in result["boxes"]:
                side = min(self.width, self.height, box[2])
                box[:] = [max(0, min(self.width - side, box[0] - self.x)),
                          max(0, min(self.height - side, box[1] - self.y)), side]
        return json.dumps(result)
