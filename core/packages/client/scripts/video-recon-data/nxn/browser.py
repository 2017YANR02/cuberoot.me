"""WebCodecs and asynchronous ONNX adapter for the native-rate reader.

Only this job's selected pixels enter this interpreter. One instance per
review, with no cache of observations or previous cube states.
"""
import json
from pathlib import Path
import cv2 as cv
import numpy as np
from pyodide.ffi import to_js
from camera_colors import background_field, calibrate
from motion import grayscale
from reader_plan import reader_plan
import track
import follow


def bgr(data, width, height):
    rgba = np.frombuffer(data.to_py(), np.uint8).reshape(height, width, 4)
    return cv.cvtColor(rgba, cv.COLOR_RGBA2BGR)


def plan(fps, first, last, order=None):
    return json.dumps(list(reader_plan(Path('/job'), Path('/frames'), fps, first, last, order)))


def frame_reader(read):
    def image(index):
        return np.frombuffer(read(index).to_py(), np.uint8).reshape(320, 320, 3)
    return image


def background(boxes_json, read):
    return background_field(json.loads(boxes_json), frame_reader(read))


class Survey:
    def __init__(self, width, height, fps, times, jpeg=None, linear=None):
        self.jpeg = jpeg
        self.resize = resizer(linear)
        self.info = dict(width=width, height=height, fps=fps)
        self.times = np.array(json.loads(times))
        self.grid = track.survey_grid(self.info, 0, len(self.times))
        self.saved = []
        self.transforms = {}
        self.data = []
        self.region = None

    def settings(self):
        stride, _, _, w, h = self.grid
        return json.dumps([stride, w, h])

    def decode(self, image, mode):
        if self.jpeg is None:
            return cv.imdecode(image, mode)
        _, _, _, w, h = self.grid
        reduced = mode == cv.IMREAD_REDUCED_COLOR_4
        scale = 4 if reduced else 1
        data = self.jpeg.decode(image, reduced)
        return np.frombuffer(data.to_py(), np.uint8).reshape((h+scale-1)//scale, (w+scale-1)//scale, 3)

    def tensor(self, index, pixels=None):
        _, _, _, w, h = self.grid
        if pixels is not None:
            image = bgr(pixels, w, h)
            self.saved.append(track.overview_image(image) if self.jpeg is None else
                              self.jpeg.encode(to_js(image.ravel()), w, h))
            area = (0, 0, w, h)
        else:
            image = self.decode(self.saved[index], cv.IMREAD_COLOR)
            area = self.region["area"]
        padded, self.transforms[index] = follow.detector_input(image, area, self.resize)
        return follow.detector_tensor(padded)

    def receive(self, index, values):
        raw = np.frombuffer(values.to_py(), np.float32).reshape(5, -1)
        row = follow.detector_boxes(raw, self.transforms.pop(index))
        assert index == len(self.data)
        self.data.append(row)

    def preview(self, index, time):
        stride, _, _, w, h = self.grid
        target = (self.prior[index] if self.region else
                  track.preview_target(self.data, self.saved[:index+1], w, h, self.decode))
        if target is not None:
            i = index * stride
            packet = follow.preview_packet(self.decode(self.saved[index], cv.IMREAD_COLOR), i, time, target)
            if packet:
                return np.frombuffer(packet, np.uint8)

    def select(self):
        _, _, _, w, h = self.grid
        self.prior, self.region = track.active_target(self.data, self.saved, w, h, self.decode)
        self.data.clear()

    def finish(self):
        _, ids, scale, w, h = self.grid
        result = track.finish_tracking(self.info, self.times, 0, len(self.times), ids,
                                       scale, w, h, self.saved, self.prior, self.region, self.data, self.decode)
        self.saved.clear()
        return json.dumps(result)


def resizer(linear):
    if linear is None:
        return cv.resize

    def resize(image, size, interpolation):
        if interpolation != cv.INTER_LINEAR:
            return cv.resize(image, size, interpolation=interpolation)
        h, w = image.shape[:2]
        data = linear(to_js(image.ravel()), w, h, *size)
        return np.frombuffer(data.to_py(), np.uint8).reshape(size[1], size[0], 3)
    return resize


class Observations:
    def __init__(self, linear=None):
        self.resize = resizer(linear)
        self.tiny = None
        self.change = []

    def append(self, pixels, width):
        frame = track.crop_detail(bgr(pixels, width, width), resize=self.resize)
        self.tiny = track.measure_change(frame, self.tiny, self.change)
        self.detail = frame
        self.current = grayscale(frame)
        return frame

    def preview(self, index, time):
        packet = follow.preview_packet(self.detail, index, time)
        if packet:
            return np.frombuffer(packet, np.uint8)

    def gray(self, pixels=None):
        if pixels is not None:
            return grayscale(np.frombuffer(pixels.to_py(), np.uint8).reshape(320, 320, 3))
        return self.current

    def motion(self):
        return json.dumps(dict(change=self.change))


def ink(frames, read):
    return calibrate(frames, 320, frame_reader(read))[0]


def pickup_candidate(change, fps):
    from pickup.cadence import candidate
    return bool(candidate(json.loads(change)["change"], fps))


def pickup_region(track_json):
    from pickup.track_hold import region
    return json.dumps(region(json.loads(track_json)))


def pickup_view(track_json, shape, read):
    from pickup import track_hold
    record = json.loads(track_json)
    x, y, side, edge, count = track_hold.region(record)
    initial = np.asarray(shape.splitlines()[1].split(), int).reshape(6, 4, 4)

    class Patch:
        def __len__(self):
            return count

        def __getitem__(self, i):
            image = bgr(read(i), edge, edge)
            return image if edge == side else cv.resize(image, (side, side))

    return json.dumps(track_hold.correct(record, Patch(), np.array([x, y]), initial))


def pickup_series(track_json, read):
    from pickup import cadence
    record = json.loads(track_json)
    get = frame_reader(read)

    class Pixels:
        def __len__(self):
            return len(record["boxes"])

        def __getitem__(self, i):
            return get(int(i))

    return json.dumps(cadence.exposures(Pixels(), record))


def pickup_plan(track_json, series_json, seeds):
    from pickup import cadence, track_hold
    record, series = json.loads(track_json), json.loads(series_json)
    seeds = track_hold.anchor_seed(seeds, record)
    return json.dumps(dict(plan=cadence.plan(Path('/job'), Path('/frames'), record, series),
                           seeds=cadence.compact_seeds(seeds, record["boxes"], series["kept"])))


def pickup_expand(track_json, series_json, path, reverse):
    from pickup import cadence
    return cadence.expand(path, json.loads(track_json)["boxes"], json.loads(series_json)["kept"], reverse)
