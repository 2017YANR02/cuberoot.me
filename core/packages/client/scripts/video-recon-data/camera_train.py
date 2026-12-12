"""Train-only OpenCV transforms for the local Ultralytics Pose loader."""
import json
import sys
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
from ultralytics import YOLO
from ultralytics.cfg import parse_key_value_pair


# Display RGB relative to each sticker's brightest channel. Preserve the renderer's shading.
PALETTE = {"0000f2": (25, 96, 255), "00d800": (10, 255, 56), "ee0000": (255, 29, 18),
           "fefe00": (255, 243, 9), "ffa100": (255, 111, 8), "ffffff": (255, 255, 255)}
CLASSES = list(PALETTE)
CAMERA_BGR = np.array(list(PALETTE.values()), dtype=np.float32)[:, ::-1] / 255
# Approximate the original desaturated render, including the pale top-face yellows.
RENDER_BGR = np.array([(14, 88, 255), (95, 255, 54), (255, 51, 30), (255, 246, 182),
                       (255, 161, 65), (255, 251, 248)], dtype=np.float32)[:, ::-1] / 255


def cube_rotations():
    # In class order: blue, green, red, yellow, orange, white. R cross U = F.
    normals = np.array([(0, 0, -1), (0, 0, 1), (1, 0, 0), (0, -1, 0), (-1, 0, 0), (0, 1, 0)])
    rotations = []
    for right in normals:
        for up in normals:
            if right @ up == 0:
                axes = np.stack([right, up, np.cross(right, up)])
                rotations.append((normals @ axes @ normals.T).argmax(axis=1))
    return np.stack(rotations)


ROTATIONS = cube_rotations()


@lru_cache(maxsize=32)
def sticker_classes(take):
    spec = json.loads((take / "take.json").read_text())
    if spec["puzzle"] != "333" or spec["classes"] != CLASSES:
        raise ValueError(f"Expected six 3x3 sticker classes in {take}")
    lut = np.zeros(len(spec["targets"]) + 1, dtype=np.int32)
    for t in spec["targets"]:
        lut[t["id"]] = CLASSES.index(t["class"])
    return lut


class Camera:
    def __init__(self, base, source, seed, balance=False):
        self.base, self.source = base, source
        self.rng = np.random.default_rng(seed)
        self.balance = balance
        self.counts = np.zeros(len(CLASSES), dtype=np.int64)
        self.seen = self.painted = self.softened = 0

    def __call__(self, labels):
        rng = self.rng
        self.seen += 1
        im = labels["img"]
        h, w = im.shape[:2]
        if rng.random() < .8:
            # The mask is still in camera coordinates here, before YOLO's geometric transforms.
            name, number = Path(labels["im_file"]).stem.rsplit("-", 1)
            take = self.base / name / self.source
            raw = cv2.imread(str(take / "instances" / (number + ".png")), cv2.IMREAD_UNCHANGED)
            if raw is None or raw.dtype != np.uint16 or raw.ndim != 2:
                raise ValueError(f"Missing instance IDs for {name}/{number}")
            ids = cv2.resize(raw, (w, h), interpolation=cv2.INTER_NEAREST_EXACT)
            lookup = sticker_classes(take)
            if self.balance:
                # Relabel every instance of a color together, even if its center is occluded.
                mapping = ROTATIONS[rng.integers(len(ROTATIONS))]
                labels["cls"] = mapping[labels["cls"].astype(np.int32)].astype(labels["cls"].dtype)
                palette = CAMERA_BGR if rng.random() < .7 else RENDER_BGR
                lut = palette[mapping[lookup]]
            else:
                lut = CAMERA_BGR[lookup]
            # ID 0 is background, 65534/65535 are the two hands. Do not recolor them.
            mask = (ids > 0) & (ids < len(lut))
            colors = np.clip(lut + rng.normal(0, .035, lut.shape), 0, 1)
            src = im[mask].astype(np.float32)
            dst = colors[ids[mask]] * src.max(axis=1, keepdims=True)
            weight = 1. if self.balance else rng.uniform(.58, 1.)
            im = im.copy()
            im[mask] = np.rint(src + weight * (dst - src)).astype(np.uint8)
            self.painted += 1
        self.counts += np.bincount(labels["cls"].ravel().astype(np.int32), minlength=len(CLASSES))
        if rng.random() < .75:
            gains = rng.uniform(.91, 1.09, 3) * rng.uniform(.94, 1.17)
            lut = (np.arange(256)[:, None] / 255) ** rng.uniform(.82, 1.22)
            im = cv2.LUT(im, np.clip(255 * lut * gains, 0, 255).astype(np.uint8).reshape(256, 1, 3))
        if rng.random() < .7:
            # Centered blur and down/up-sampling keep keypoint coordinates unchanged.
            self.softened += 1
            if rng.random() < .5:
                k = int(rng.choice([3, 5, 7, 9]))
                c = k // 2
                theta = rng.uniform(0, np.pi)
                x, y = round(c * np.cos(theta)), round(c * np.sin(theta))
                kernel = np.zeros((k, k), np.float32)
                cv2.line(kernel, (c-x, c-y), (c+x, c+y), 1)
                im = cv2.filter2D(im, -1, kernel / kernel.sum())
            scale = rng.uniform(.28, .9)
            small = cv2.resize(im, (round(w*scale), round(h*scale)), interpolation=cv2.INTER_AREA)
            if rng.random() < .55:
                ok, encoded = cv2.imencode(".jpg", small, [cv2.IMWRITE_JPEG_QUALITY, int(rng.integers(45, 91))])
                if not ok:
                    raise ValueError("JPEG augmentation failed")
                small = cv2.imdecode(encoded, cv2.IMREAD_COLOR)
            im = cv2.resize(small, (w, h), interpolation=cv2.INTER_LINEAR)
        labels["img"] = im
        return labels


def main():
    args = sys.argv[1:]
    balance = "--balance-colors" in args
    opts = dict(parse_key_value_pair(s) for s in args if s != "--balance-colors")
    model = YOLO(opts.pop("model"))
    camera = Camera(Path(opts["data"]).parent.parent, opts["name"], opts["seed"], balance)

    def install(trainer):
        ds = trainer.train_loader.dataset
        if not ds.augment or trainer.args.workers or trainer.args.cache or trainer.args.mosaic:
            raise ValueError("Camera augmentation requires the single-process, uncached training loader")
        if [trainer.data["names"][i] for i in range(len(trainer.data["names"]))] != CLASSES:
            raise ValueError("Unexpected label order for camera training")
        ds.transforms.insert(0, camera)

    def audit(trainer):
        with (trainer.save_dir / "camera.jsonl").open("a") as log:
            log.write(json.dumps(dict(epoch=trainer.epoch + 1, seen=camera.seen, painted=camera.painted,
                                      softened=camera.softened, class_counts=camera.counts.tolist())) + "\n")

    model.add_callback("on_train_start", install)
    model.add_callback("on_train_epoch_end", audit)
    # Do not rebuild the loader during the last ten epochs and lose the custom transform.
    model.train(**opts, close_mosaic=0, degrees=18, perspective=.00035)


if __name__ == "__main__":
    main()
