"""Offline 4x4 to 7x7 camera correction. Launch with locator-train.mts --refine.

Each visible square is rectified by a *noisy* initial camera. A small shared
CNN estimates the correction to nine locations and their log uncertainty.
There is no specific cube orientation, sticker palette, scramble or temporal
state at the input. Inference uses the corresponding TypeScript sampler.
"""
import argparse
import hashlib
import importlib
import json
import math
import os
from pathlib import Path

import cv2
import numpy as np
import torch
from torch import nn

base = importlib.import_module("locator-train")
WIDTH, FACE, STRIDE, BATCH, STEPS = 48, 32, 16, 32, 120
ANCHORS = np.array([[x, y, 1] for y in (7.5, 23.5, 39.5) for x in (7.5, 23.5, 39.5)]).T


def plane(axis, sign):
    # Pixel index on the canonical square -> world. The face at +Z is
    # viewed with X to the right and Y upwards. Other faces cycle axes.
    p = np.zeros((3, 3))
    p[axis, 2] = sign * 1.5
    p[(axis + 1) % 3] = [sign * 3 / FACE, 0, -23.5 * sign * 3 / FACE]
    p[(axis + 2) % 3] = [0, -3 / FACE, 23.5 * 3 / FACE]
    return p


PLANES = {(i, s): plane(i, s) for i in range(3) for s in (-1, 1)}


def camera_matrix(camera):
    # OpenCV treats an integer pixel index as its centre.
    x, y, scale, perspective, rotation = camera
    p = rotation * np.array([[scale], [-scale], [-perspective]])
    p[:2] += np.array([[x - .5], [y - .5]]) * p[2]
    return p, np.array([x - .5, y - .5, 1])


def homography(camera, face):
    p, offset = camera
    h = p @ face
    h[:, 2] += offset
    return h


def perturb(camera, rng):
    x, y, scale, perspective, rotation = camera
    level = rng.uniform(.32, 1.2)
    dx, dy, size, distance = np.clip(rng.normal(0, 1, 4), -2.4, 2.4) * level
    omega = rng.normal(0, .107 * level, 3)
    return (x + .15 * scale * dx, y + .15 * scale * dy,
            scale * math.exp(.094 * size), min(.145, max(0, perspective + .033 * distance)),
            cv2.Rodrigues(omega)[0] @ rotation)


def serialized(camera):
    x, y, scale, perspective, (right, up, toward) = camera
    return dict(x=x, y=y, scale=scale, perspective=perspective, right=right.tolist(),
                up=up.tolist(), toward=toward.tolist())


def sample_face(im, order, target, prior, axis):
    visible = prior[-1][2, axis]
    face = PLANES[axis, 1 if visible > 0 else -1]
    initial = homography(camera_matrix(prior), face)
    expected = homography(camera_matrix(target), face)
    warp = cv2.warpPerspective(im, initial, (WIDTH, WIDTH), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
                               borderMode=cv2.BORDER_CONSTANT, borderValue=(128, 128, 128))
    points = np.linalg.solve(initial, expected @ ANCHORS)
    errors = (points[:2] / points[2:] - ANCHORS[:2]) / 4
    # Large offsets on almost invisible faces have no reliable inverse.
    # Keep their uncertainty in the loss, with a bound on influence.
    label = np.clip(errors, -3, 3).reshape(2, 3, 3)
    inputs = np.empty((WIDTH, WIDTH, 4), dtype=np.uint8)
    inputs[:, :, :3] = warp
    inputs[:, :, 3] = 32 + 64 * (order - 4)
    return inputs, label


class Scenes(base.Scenes):
    def __init__(self, views, seed, real=None, blender=None, records=()):
        active = ("444", "555", "666", "777")
        super().__init__([view for view in views if view["id"] in active], seed, real, blender,
                         [r for r in records if r["name"].endswith(active)], True)
        self.moving = [i for i, v in enumerate(self.views) if v["moving"]]

    def frame(self, rng, index=None):
        if index is None and self.records and rng.random() < .12:
            i = rng.integers(len(self.records))
            frame, x, y, _ = self.crops[self.real_count + i]
            record = self.records[i]
            cam = record["camera"]
            basis = np.array([cam[k] for k in ("right", "up", "toward")])
            return (frame, int(record["name"][-1]),
                    (x, y, cam["scale"] * frame.shape[0], cam["perspective"], basis), "blender")
        if index is None:
            index = self.moving[rng.integers(len(self.moving))] if rng.random() < .19 else rng.integers(len(self.views))
        view = self.views[index]
        cam = view["camera"]
        basis = np.array([cam[k] for k in ("right", "up", "toward")])
        camera = (80.25, 80.25, cam["scale"], cam["perspective"], basis)
        stage = "moving" if view["moving"] else "solved" if view["solved"] else "mixed"
        image = cv2.resize(self.background(rng, False), (160, 160))
        patch = self.patches[index]
        opaque = patch[:, :, 3] > 127
        image[opaque] = patch[:, :, :3][opaque]
        if rng.random() < .76:
            # Multiple partially overlapping fingers, with occasional severe
            # occlusion of one face. Rotate the hands relative to the grid.
            skin = np.array([219, 165, 133]) * rng.uniform(.44, 1.16)
            roll = rng.uniform(-math.pi, math.pi)
            co, si = math.cos(roll), math.sin(roll)
            for side in (-1, 1):
                for _ in range(int(rng.integers(1, 5))):
                    x = side * rng.uniform(28, 62)
                    y = rng.uniform(-37, 37)
                    centre = (round(80 + co*x - si*y), round(80 + si*x + co*y))
                    axes = (int(rng.integers(16, 35)), int(rng.integers(4, 11)))
                    color = np.clip(skin + rng.normal(0, 10, 3), 0, 255).astype(int).tolist()
                    cv2.ellipse(image, centre, axes, math.degrees(roll) + rng.uniform(-45, 45),
                                0, 360, color, -1, cv2.LINE_AA)
        if rng.random() < .25:
            glare = np.zeros((160, 160), np.uint8)
            centre = tuple(rng.integers(48, 111, 2).tolist())
            axes = (int(rng.integers(12, 29)), int(rng.integers(4, 20)))
            cv2.ellipse(glare, centre, axes, rng.uniform(-90, 90), 0, 360, int(rng.integers(55, 215)), -1)
            glare = cv2.GaussianBlur(glare, (13, 13), rng.uniform(1, 4))
            image = cv2.add(image, cv2.cvtColor(glare, cv2.COLOR_GRAY2RGB))
        if rng.random() < .77:
            image = cv2.GaussianBlur(image, (7, 7), rng.uniform(.3, 1.4), sigmaY=rng.uniform(.3, 1.4))
        if rng.random() < .64:
            gain = rng.uniform(.81, 1.18, 3) * rng.uniform(.76, 1.28)
            lut = (np.arange(256)[:, None] / 255) ** rng.uniform(.76, 1.26)
            image = cv2.LUT(image, np.clip(255 * gain * lut, 0, 255).astype(np.uint8).reshape(256, 1, 3))
        return image, int(view["id"][0]), camera, stage

    def sample(self, rng):
        im, order, target, _ = self.frame(rng)
        prior = perturb(target, rng)
        visible = np.flatnonzero(np.abs(prior[-1][2]) - 1.5 * prior[3] > .16)
        return sample_face(im, order, target, prior, visible[rng.integers(len(visible))])

    def validation(self, rng, directory):
        images, labels, samples = [], [], []
        for i in range(len(self.views)):
            frame, order, target, stage = self.frame(rng, i)
            prior = perturb(target, rng)
            images.append(frame)
            labels.append(dict(order=order, camera=serialized(target), prior=serialized(prior), stage=stage))
            for axis in np.flatnonzero(np.abs(prior[-1][2]) - 1.5 * prior[3] > .16):
                samples.append(sample_face(frame, order, target, prior, axis))
        (directory / "check.json").write_text(json.dumps(labels, allow_nan=False))
        (directory / "check.rgb").write_bytes(np.stack(images).tobytes())
        return samples


def network():
    layers = []
    channels = 4
    for stride, count in ((2, 8), (1, 8), (2, 12), (1, 12), (2, 20), (1, 20),
                          (2, 32), (1, 32), (1, 32)):
        layers.extend([nn.Conv2d(channels, count, 2 + stride, stride=stride, padding=1, bias=False),
                       nn.BatchNorm2d(count), nn.LeakyReLU(.08)])
        channels = count
    layers.append(nn.Conv2d(channels, 4, 1))
    return nn.Sequential(*layers)


def objective(prediction, labels):
    residual = torch.sqrt((prediction[:, :2] - labels).square() + .0016)
    log_scale = prediction[:, 2:].clamp(-3.5, 2)
    return (residual * (-log_scale).exp() + log_scale).mean()


def fit(args):
    cfg = args.out / "views.json"
    data = json.loads(cfg.read_text())
    device = torch.device(args.device)
    torch.manual_seed(args.seed)
    train = Scenes(data["train"], args.seed, args.real, args.blender, data["blender"])
    val = Scenes(data["val"], args.seed + 1)
    samples = val.validation(np.random.default_rng(args.seed + 2), args.out)
    print("Views", len(train.views), "backgrounds", train.real_count, "Blender", len(train.records),
          "validation faces", len(samples), "PyTorch", torch.__version__, "OpenCV", cv2.__version__, "device", device)
    model = network().to(device)
    opt = torch.optim.AdamW(model.parameters(), lr=.002, weight_decay=.0005)
    digest = hashlib.sha256(cfg.read_bytes() + Path(__file__).read_bytes() + Path(base.__file__).read_bytes())
    for image, x, y, extent in train.crops:
        digest.update(image.tobytes())
        digest.update(np.array([x, y, extent], np.float64).tobytes())
    fingerprint = digest.hexdigest()
    best, start = math.inf, 0
    if args.resume:
        state = torch.load(args.resume, map_location="cpu", weights_only=True)
        if state["fingerprint"] != fingerprint or state["epochs"] != args.epochs:
            raise ValueError("Input, source or schedule mismatch")
        start, best = state["epoch"], state["best"]
        model.load_state_dict(state["model"])
        opt.load_state_dict(state["optimizer"])
        (args.out / "export.json").write_bytes(args.resume.with_name("export.json").read_bytes())
    for epoch in range(start, args.epochs):
        model.train()
        rng = np.random.default_rng([args.seed, epoch, 29])
        rate = .00012 + .002 * (.5 + .5 * math.cos(math.pi * epoch / args.epochs))
        for group in opt.param_groups:
            group["lr"] = rate
        total = 0.
        for _ in range(STEPS):
            x, y = base.tensors([train.sample(rng) for _ in range(BATCH)], device)
            opt.zero_grad(set_to_none=True)
            loss = objective(model(x), y)
            loss.backward()
            opt.step()
            total += loss.item()
        model.eval()
        with torch.no_grad():
            score = 0.
            for i in range(0, len(samples), BATCH):
                x, y = base.tensors(samples[i:i+BATCH], device)
                score += objective(model(x), y).item() * len(x)
            score /= len(samples)
        if not math.isfinite(score):
            raise ValueError("Non-finite validation")
        print(f"epoch {epoch+1} training {total/STEPS:.5f} validation {score:.5f}")
        if score < best:
            best = score
            base.export(model, args.out / "export.json", False, (WIDTH, STRIDE, FACE))
        checkpoint = args.out / "partial.pt"
        torch.save(dict(epoch=epoch+1, epochs=args.epochs, model=model.state_dict(), optimizer=opt.state_dict(),
                        fingerprint=fingerprint, best=best), checkpoint)
        checkpoint.replace(args.out / "last.pt")
        with (args.out / "epochs.jsonl").open("a") as f:
            f.write(json.dumps(dict(epoch=epoch+1, rate=rate, loss=total/STEPS, val=score, best=best)) + "\n")


if __name__ == "__main__":
    cv2.setNumThreads(1)
    torch.set_num_threads(3)
    torch.set_num_interop_threads(1)
    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    parser.add_argument("device", choices=["mps", "cpu"])
    parser.add_argument("seed", type=int)
    parser.add_argument("epochs", type=int)
    parser.add_argument("--resume", type=Path)
    parser.add_argument("--real", type=Path)
    parser.add_argument("--blender", type=Path)
    options = parser.parse_args()
    if (options.out.parent.parent / "train.lock").read_text() != str(os.getppid()):
        raise ValueError("Run with locator-train.mts --refine under the local training monitor")
    fit(options)
