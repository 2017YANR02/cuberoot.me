"""Offline training only, invoked by locator-train.mts with a resource guard.

Use PyTorch and OpenCV from the same isolated environment as camera_train.py.
The browser executes the fused quantized export without either dependency.
"""
import argparse
import base64
import hashlib
import itertools
import json
import math
import os
from pathlib import Path

import cv2
import numpy as np
import torch
from torch import nn
from torch.nn import functional as F

N, STRIDE, BASE, BATCH, STEPS = 112, 8, 32, 24, 100
GRID = N // STRIDE
CROP, SPAN = 64, 44


def image(path):
    frame = cv2.imread(str(path), cv2.IMREAD_COLOR)
    if frame is None:
        raise ValueError(f"Cannot read {path}")
    return cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)


def real_frames(manifest):
    """Local labels are [frame, x, y, extent] on a square, 192 pixel reference."""
    if manifest is None:
        return
    data = json.loads(manifest.read_text())
    if data["schema"] != "locator.xy-size.v1":
        raise ValueError("Unsupported labels")
    held = manifest.with_name("independent.json")
    reserved = set()
    if held.exists():
        reserved = {hashlib.sha256((held.parent / item["file"]).read_bytes()).digest()
                    for item in json.loads(held.read_text())["clips"]}
    for record in data["clips"]:
        path = (manifest.parent / record["file"]).resolve()
        if not path.is_file() or path.parent.parent.name not in ("train-only", "pose-training") or path.stat().st_size > 64 << 20:
            raise ValueError("Expected local training video")
        if hashlib.sha256(path.read_bytes()).digest() in reserved:
            raise ValueError("Training video also belongs to the independent split")
        source = cv2.VideoCapture(str(path))
        try:
            position = 0
            for target, x, y, extent in record["samples"]:
                if target < position or not (0 < x < 192 and 0 < y < 192 and 0 < extent <= 192):
                    raise ValueError("Bad training box or frame order")
                while position < target:
                    if not source.grab():
                        raise ValueError("Missing training frame")
                    position += 1
                ok, frame = source.read()
                position += 1
                if not ok or frame.shape[0] != frame.shape[1]:
                    raise ValueError("Expected square training frames")
                yield cv2.cvtColor(cv2.resize(frame, (192, 192), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB), x, y, extent
        finally:
            source.release()


def blender_frames(root, records):
    if root is None:
        return
    for record in records:
        source = root / record["name"] / "images" / f"{record['frame']:06d}.png"
        im = cv2.resize(image(source), (192, 192), interpolation=cv2.INTER_AREA)
        yield im, record["x"] * 192, record["y"] * 192, record["size"] * 192


def make_patch(view, rng, pose):
    """Physical cap projections, random exposure, seam and material variation."""
    colors = {color: np.array(list(bytes.fromhex(color)), np.float32) for color, *_ in view["faces"]}
    shade = rng.uniform(.71, 1.24)
    saturation = rng.uniform(.68, 1.1)
    for key, rgb in colors.items():
        colors[key] = (rgb * saturation + rgb.max() * (1 - saturation) + rng.normal(0, 12, 3)) * shade
    width = 320 if pose else 160
    patch = np.zeros((width, width, 4), np.uint8)
    faces = [(color, light, np.array(coords, np.float32 if pose else np.int32).reshape(-1, 2) + 80)
             for color, light, *coords in view["faces"]]
    background = int(rng.integers(8, 62))
    if pose:
        # Stickerless cubes have almost no dark seams, but the rounded
        # corners still leave a distinctive star at a junction of four caps.
        inset = rng.uniform(-.155, -.075) if rng.random() < .68 else rng.uniform(-.06, .1)
        radius = rng.uniform(.045, .15)
        points = np.stack([p for _, _, p in faces])
        points += (points.mean(axis=1, keepdims=True) - points) * inset
        bevel = [(1 - radius) * points + radius * np.roll(points, k, axis=1) for k in (1, -1)]
        bevel = np.rint(2 * np.stack(bevel, axis=2)).astype(np.int32).reshape(len(faces), -1, 2)
        faces = [(col, light, p) for (col, light, _), p in zip(faces, bevel)]
    hull = cv2.convexHull(np.concatenate([p for _, _, p in faces]))
    cv2.fillConvexPoly(patch, hull, (background, background, background, 255))
    rgb = np.array([colors[c] * (light / 100) for c, light, _ in faces])
    rgb = np.clip(rgb + rng.normal(0, 6, rgb.shape), 0, 255).astype(np.uint8).tolist()
    for (_, _, points), col in zip(faces, rgb):
        cv2.fillConvexPoly(patch, points, (*col, 255))
    return cv2.resize(patch, (160, 160), interpolation=cv2.INTER_AREA) if pose else patch


class Scenes:
    def __init__(self, views, seed, real=None, blender=None, records=(), pose=False):
        rng = np.random.default_rng(seed)
        self.views = views
        self.pose = pose
        self.patches = [make_patch(v, rng, pose) for v in views]
        self.crops = list(real_frames(real))
        self.backgrounds = []
        for frame, x, y, size in self.crops:
            mask = np.zeros(frame.shape[:2], np.uint8)
            cv2.circle(mask, (x, y), int(.79 * size), 255, -1)
            self.backgrounds.append(cv2.inpaint(frame, mask, 3, cv2.INPAINT_TELEA))
        self.real_count = len(self.crops)
        self.crops.extend(blender_frames(blender, records))
        self.records = records

    def background(self, rng, absent):
        if absent:
            mode = rng.random()
            if mode < (.22 if self.pose else .30):
                # Match the CPU reader's bilinear downsample. Sampling only
                # native-resolution noise misses its lower-contrast aliases.
                side = N if self.pose or mode < .12 else int(rng.integers(N + 1, 3 * N))
                raw = rng.integers(0, 256, (side, side, 3), np.uint8)
                return raw if side == N else cv2.resize(raw, (N, N), interpolation=cv2.INTER_LINEAR)
            if mode < (.36 if self.pose else .43):
                return np.full((N, N, 3), rng.integers(0, 256, 3), dtype=np.uint8)
        if self.backgrounds and rng.random() < .5:
            im = self.backgrounds[rng.integers(len(self.backgrounds))]
            a, b = rng.integers(0, 80, 2)
            im = im[a:a+N, b:b+N].copy()
        else:
            low = int(rng.integers(1, 14))
            im = cv2.resize(rng.integers(0, 256, (low, low, 3), np.uint8), (N, N))
            gray = cv2.cvtColor(cv2.cvtColor(im, cv2.COLOR_RGB2GRAY), cv2.COLOR_GRAY2RGB)
            sat = rng.uniform(.02, .75)
            im = cv2.addWeighted(gray, 1 - sat, im, sat, rng.uniform(-65, 40))
            for _ in range(int(rng.integers(9))):
                x, y, w, h = rng.integers(0, N, 4).tolist()
                color = rng.integers(10, 246, 3).tolist()
                cv2.rectangle(im, (x, y), (w, h), color, -1 if rng.random() < .6 else 2)
        # Small lettering, timer readouts and graphic marks can compete with
        # puzzle-sized high-contrast details in a competition scene.
        if rng.random() < .36:
            x, y = rng.integers(0, N - 16, 2).tolist()
            for _ in range(3):
                token = str(rng.integers(10)) if rng.random() < .6 else chr(rng.integers(65, 91))
                color = rng.integers(0, 256, 3).tolist()
                cv2.putText(im, token, (x, y + 15), cv2.FONT_HERSHEY_SIMPLEX, .45, color, 2, cv2.LINE_AA)
                x += 10
        if not self.pose and rng.random() < .43:
            # A second saturated blob can be a jersey badge, a timer or a
            # printed icon. Give the detector plausible hard negatives.
            x, y = rng.integers(2, N - 2, 2).tolist()
            radius = int(rng.integers(4, 15))
            center = (x, y)
            sector = 360 // int(rng.integers(2, 6))
            for start in range(0, 360, sector):
                color = rng.integers(0, 256, 3).tolist()
                cv2.ellipse(im, center, (radius, radius), 0, start, start + sector, color, -1)
            cv2.circle(im, center, radius, (20, 20, 20), 1)
            if rng.random() < .8:
                cv2.putText(im, chr(rng.integers(65, 91)), (x-radius//2, y+radius//2),
                            cv2.FONT_HERSHEY_SIMPLEX, radius / 24, (245, 245, 242), 2, cv2.LINE_AA)
        return im

    def sample(self, rng, view_id=None):
        # A projection is placed at random pixel coordinates. Padding follows
        # the same aspect-preserving resize convention as the worker.
        px, py = (0, 0)
        if rng.random() < .68:
            gap = int(rng.integers(1, 31))
            px, py = (gap, 0) if rng.random() < .5 else (0, gap)
        size = min(math.exp(rng.uniform(math.log(10), math.log(101))), N - 2 * max(px, py))
        partial = rng.random() < .24
        edge = size * (rng.uniform(.29, .48) if partial else .48)
        x = rng.uniform(px + edge, N - px - edge)
        y = rng.uniform(py + edge, N - py - edge)
        if partial:
            if rng.random() < .5:
                x = px + edge if rng.random() < .5 else N - px - edge
            else:
                y = py + edge if rng.random() < .5 else N - py - edge
        absent = view_id is None and rng.random() < .20
        if view_id is None and not absent and self.crops and rng.random() < .33:
            n = len(self.crops)
            lo, hi = 0, n
            if 0 < self.real_count < n:
                if rng.random() < .54:
                    hi = self.real_count
                else:
                    lo = self.real_count
            crop, cx, cy, extent = self.crops[rng.integers(lo, hi)]
            matrix = cv2.getRotationMatrix2D((cx, cy), rng.uniform(-30, 30), size / extent)
            matrix[:, 2] += [x - cx, y - cy]
            im = cv2.warpAffine(crop, matrix, (N, N), borderMode=cv2.BORDER_REPLICATE)
        else:
            im = self.background(rng, absent)
            if not absent:
                index = view_id if view_id is not None else rng.integers(len(self.patches))
                scale = size / 96
                patch = cv2.warpAffine(self.patches[index], np.array([[scale, 0, x - 80 * scale],
                                                                       [0, scale, y - 80 * scale]]), (N, N))
                mask = patch[:, :, 3] > 127
                im[mask] = patch[:, :, :3][mask]
                if rng.random() < .78:
                    skin = np.array([218, 163, 131]) * rng.uniform(.52, 1.19)
                    for side in (-1, 1):
                        for _ in range(int(rng.integers(1, 4))):
                            loc = (round(x + side * size * rng.uniform(.32, .64)), round(y + size * rng.uniform(-.36, .45)))
                            axes = (max(2, round(size * rng.uniform(.17, .39))), max(1, round(size * rng.uniform(.04, .12))))
                            color = np.clip(skin + rng.normal(0, 9, 3), 0, 255).astype(int).tolist()
                            cv2.ellipse(im, loc, axes, rng.uniform(-42, 42), 0, 360, color, -1)
        if rng.random() < .78:
            gain = rng.uniform(.82, 1.15, 3) * rng.uniform(.75, 1.28)
            lut = (np.arange(256)[:, None] / 255) ** rng.uniform(.76, 1.35)
            im = cv2.LUT(im, np.clip(255 * gain * lut, 0, 255).astype(np.uint8).reshape(256, 1, 3))
        if rng.random() < .57:
            im = cv2.GaussianBlur(im, (5, 5), rng.uniform(.46, 1.4))
        if px:
            im[:, :px] = im[:, -px:] = 128
        if py:
            im[:py] = im[-py:] = 128
        return im, [x, y, 0 if absent else size]


# Fifteen distinct coefficients of a symmetric fourth-order tensor in 3D.
# Multiplicities make the Euclidean distance in this basis equal to the
# Frobenius distance between tensors. Subtract the isotropic expectation.
TERMS = np.array(list(itertools.combinations_with_replacement(range(3), 4)))
MULTIPLICITY = np.sqrt([len(set(itertools.permutations(t))) for t in TERMS])
ISOTROPIC = np.array([.6 if a == d else .2 if a == b and c == d else 0. for a, b, c, d in TERMS])


def orientation(camera, angle):
    # R maps local directions to the right, up and toward camera coordinates.
    # A fourth power retains directions modulo the cube's 24 proper symmetries
    # and is continuous through boundaries where a different face dominates.
    rad = math.radians(angle)
    co, si = math.cos(rad), math.sin(rad)
    right, up, toward = [np.array(camera[k]) for k in ("right", "up", "toward")]
    basis = np.stack((co * right - si * up, si * right + co * up, toward))
    target = (np.prod(basis[TERMS], axis=1).sum(axis=1) - ISOTROPIC) * MULTIPLICITY
    return target, basis


class PoseScenes(Scenes):
    def sample(self, rng, view_id=None):
        # The detector normally leaves a residual centre and size error.
        # Train over these offsets, independently of that detector's weights.
        size = SPAN * math.exp(np.clip(rng.normal(-.025, .145), -.43, .32))
        dx, dy = np.clip(rng.normal(0, 3.4, 2), -9, 9)
        cx, cy = (CROP - 1) / 2 + dx, (CROP - 1) / 2 + dy
        angle = rng.uniform(-180, 180)
        absent = view_id is None and rng.random() < .09
        use_blender = view_id is None and not absent and self.records and rng.random() < .15
        index = view_id if view_id is not None else rng.integers(len(self.patches))
        camera = self.views[index]["camera"]
        scale = camera["scale"] * size / 96
        if use_blender:
            i = rng.integers(len(self.records))
            source, x, y, extent = self.crops[self.real_count + i]
            camera = self.records[i]["camera"]
            scale = camera["scale"] * 192 * size / extent
            matrix = cv2.getRotationMatrix2D((x, y), angle, size / extent)
            matrix[:, 2] += [cx - x, cy - y]
            im = cv2.warpAffine(source, matrix, (CROP, CROP), borderMode=cv2.BORDER_REPLICATE)
        else:
            im = self.background(rng, absent)[:CROP, :CROP].copy()
            if not absent:
                matrix = cv2.getRotationMatrix2D((80, 80), angle, size / 96)
                matrix[:, 2] += [cx - 80, cy - 80]
                patch = cv2.warpAffine(self.patches[index], matrix, (CROP, CROP))
                mask = patch[:, :, 3] > 127
                im[mask] = patch[:, :, :3][mask]
                if rng.random() < .72:
                    skin = np.array([219, 160, 127]) * rng.uniform(.45, 1.15)
                    for side in (-1, 1):
                        for _ in range(int(rng.integers(1, 4))):
                            loc = (round(cx + side * size * rng.uniform(.31, .61)), round(cy + size * rng.uniform(-.39, .45)))
                            axes = (round(size * rng.uniform(.18, .34)), round(size * rng.uniform(.04, .115)))
                            color = np.clip(skin + rng.normal(0, 11, 3), 0, 255).astype(int).tolist()
                            cv2.ellipse(im, loc, axes, rng.uniform(-55, 55), 0, 360, color, -1)
        if rng.random() < .66:
            gain = rng.uniform(.83, 1.15, 3) * rng.uniform(.78, 1.29)
            lut = (np.arange(256)[:, None] / 255) ** rng.uniform(.72, 1.35)
            im = cv2.LUT(im, np.clip(255 * gain * lut, 0, 255).astype(np.uint8).reshape(256, 1, 3))
        if rng.random() < .24:
            # A reflected overhead lamp can clip several adjacent stickers
            # to white while leaving the remaining facets readable.
            glare = np.zeros((CROP, CROP), dtype=np.uint8)
            point = (round(cx + rng.uniform(-.31, .31) * size), round(cy + rng.uniform(-.4, .29) * size))
            axes = (round(rng.uniform(.16, .37) * size), round(rng.uniform(.05, .23) * size))
            cv2.ellipse(glare, point, axes, rng.uniform(-90, 90), 0, 360, int(rng.integers(80, 255)), -1)
            glare = cv2.GaussianBlur(glare, (11, 11), rng.uniform(.9, 3.4))
            im = cv2.add(im, cv2.cvtColor(glare, cv2.COLOR_GRAY2RGB))
        if rng.random() < .8:
            im = cv2.GaussianBlur(im, (5, 5), rng.uniform(.3, 1.2), sigmaY=rng.uniform(.3, 1.2))
        else:
            im = cv2.convertScaleAbs(im, alpha=1, beta=rng.uniform(-25, 19))
        if rng.random() < .15:
            side = int(rng.integers(26, 50))
            im = cv2.resize(cv2.resize(im, (side, side), interpolation=cv2.INTER_AREA), (CROP, CROP))
        coeffs, basis = orientation(camera, angle)
        target = [*coeffs, dx / 4, dy / 4, 5 * math.log(4.8 * scale / SPAN), (camera["perspective"] - .075) / .05, 1]
        if absent:
            target = [0.] * len(target)
        if view_id is not None:
            self.views[index]["reference"] = dict(
                x=float(cx + .5), y=float(cy + .5), size=size, scale=scale, perspective=camera["perspective"],
                right=basis[0].tolist(), up=basis[1].tolist(), toward=basis[2].tolist(),
            )
        return im, target


def network(pose):
    layers = []
    channels = 3
    schedule = ([(4, 12), (4, 20), (3, 20), (4, 32), (3, 40), (4, 56), (3, 64), (2, 64), (2, 96)] if pose else
                [(4, 8), (4, 12), (4, 16), (3, 24), (3, 24), (3, 24), (3, 16)])
    for k, count in schedule:
        layers.extend([nn.Conv2d(channels, count, k, stride=1 if k == 3 else 2, padding=int(k > 2), bias=False),
                       nn.BatchNorm2d(count), nn.LeakyReLU(.08)])
        channels = count
    layers.append(nn.Conv2d(channels, 20 if pose else 4, 1))
    return nn.Sequential(*layers)


def tensors(samples, device):
    frames, targets = zip(*samples)
    inputs = torch.from_numpy(np.stack(frames)).to(device).permute(0, 3, 1, 2) / 127.5 - 1
    return inputs, torch.as_tensor(np.array(targets, np.float32), device=device)


def objective(pred, labels, cells):
    if pred.shape[1] == 20:
        result = pred[:, :, 0, 0]
        uncertainty = F.binary_cross_entropy_with_logits(result[:, 19], labels[:, 19])
        directions = (result[:, :15] - labels[:, :15]).square().sum(dim=1)
        pose = F.smooth_l1_loss(result[:, 15:19], labels[:, 15:19], reduction="none", beta=.4)
        local = pose[:, :3].sum(dim=1) + .18 * pose[:, 3]
        return (directions + .25 * local * labels[:, 19]).mean() + .12 * uncertainty
    offset = labels[:, :2, None, None] / STRIDE - cells
    weight = ((offset.abs().amax(dim=1) <= .84) & (labels[:, 2, None, None] > 0)).float()
    heat = pred[:, 0]
    p = heat.sigmoid()
    err = F.binary_cross_entropy_with_logits(heat, weight, reduction="none")
    # Focal penalty avoids swamping the handful of positives with 196 cells.
    classification = (err * ((1 - p).square() * weight + .35 * p.square() * (1 - weight))).sum()
    extent = (labels[:, 2, None, None].clamp_min(1) / BASE).log()
    pos = F.smooth_l1_loss(pred[:, 1:3], offset, beta=.12, reduction="none").sum(dim=1)
    scale = F.smooth_l1_loss(pred[:, 3], extent.expand_as(heat), beta=.12, reduction="none")
    # A two-pixel offset can move a small cube one full cubie off target.
    centering = (-.42 * extent).exp().clamp(.6, 1.6)
    return (classification + ((pos * centering + .8 * scale) * weight).sum()) / weight.sum().clamp_min(1)


def export(model, path, pose, shape=None):
    layers = []
    for i in range(0, len(model), 3):
        layer = model[i]
        if i + 1 < len(model):
            layer = torch.nn.utils.fusion.fuse_conv_bn_eval(layer, model[i + 1])
        w = layer.weight.detach().cpu().numpy().transpose(2, 3, 1, 0)
        scale = np.maximum(1e-12, np.max(np.abs(w), axis=(0, 1, 2))) / 127
        packed = np.rint(w / scale).clip(-127, 127).astype(np.int8)
        layers.append(dict(kernel=layer.kernel_size[0], stride=layer.stride[0], scale=scale.tolist(),
                           bias=layer.bias.detach().cpu().tolist(), data=base64.b64encode(packed.tobytes()).decode()))
    width, stride, base = shape or ((CROP, CROP, SPAN) if pose else (N, STRIDE, BASE))
    result = dict(width=width, stride=stride, base=base, layers=layers)
    path.write_text(json.dumps(result, separators=(",", ":"), allow_nan=False) + "\n")


def fit(args):
    cfg = args.out / "views.json"
    data = json.loads(cfg.read_text())
    device = torch.device(args.device)
    torch.manual_seed(args.seed)
    dataset = PoseScenes if args.pose else Scenes
    train = dataset(data["train"], args.seed, args.real, args.blender, data["blender"], pose=args.pose)
    val = dataset(data["val"], args.seed + 1, pose=args.pose)
    rng = np.random.default_rng(args.seed + 2)
    samples = [val.sample(rng, i) for i in range(len(val.views))]
    print("Views", len(train.views), "real", train.real_count, "Blender", len(train.crops) - train.real_count,
          "validation", len(samples), "PyTorch", torch.__version__, "OpenCV", cv2.__version__, "device", device)
    grid = torch.arange(GRID, device=device).float() + .5
    cells = torch.stack(torch.meshgrid(grid, grid, indexing="xy"))[None, ...]
    model = network(args.pose).to(device)
    opt = torch.optim.AdamW(model.parameters(), lr=.002, weight_decay=.0005)
    digest = hashlib.sha256(cfg.read_bytes() + Path(__file__).read_bytes())
    for frame, cx, cy, extent in train.crops:
        digest.update(frame.tobytes())
        digest.update(np.array([cx, cy, extent], np.float64).tobytes())
    fingerprint = digest.hexdigest()
    best, start = math.inf, 0
    if args.resume:
        state = torch.load(args.resume, map_location="cpu", weights_only=True)
        if state["fingerprint"] != fingerprint or state["epochs"] != args.epochs:
            raise ValueError("Cannot resume with different inputs, code or schedule")
        start, best = state["epoch"], state["best"]
        model.load_state_dict(state["model"])
        opt.load_state_dict(state["optimizer"])
        (args.out / "export.json").write_bytes(args.resume.with_name("export.json").read_bytes())
    # Export the actual validation input and labels for the separate TS evaluator.
    (args.out / "check.rgb").write_bytes(np.stack([im for im, _ in samples]).tobytes())
    if args.pose:
        labels = [dict(id=v["id"], pitch=v["pitch"], moving=v["moving"], solved=v["solved"], camera=v["reference"])
                  for v in val.views]
    else:
        labels = [dict(x=x, y=y, size=s, id=view["id"], pitch=view["pitch"])
                  for (_, (x, y, s)), view in zip(samples, val.views)]
    (args.out / "check.json").write_text(json.dumps(labels))
    steps = 125 if args.pose else STEPS
    for epoch in range(start, args.epochs):
        model.train()
        rng = np.random.default_rng([args.seed, epoch, 29])
        rate = .00015 + .0022 * (.5 + .5 * math.cos(math.pi * epoch / args.epochs))
        for group in opt.param_groups:
            group["lr"] = rate
        total = 0.
        for _ in range(steps):
            x, y = tensors([train.sample(rng) for _ in range(BATCH)], device)
            opt.zero_grad(set_to_none=True)
            loss = objective(model(x), y, cells)
            loss.backward()
            opt.step()
            total += loss.item()
        model.eval()
        with torch.no_grad():
            score = 0.
            for i in range(0, len(samples), BATCH):
                x, y = tensors(samples[i:i + BATCH], device)
                score += objective(model(x), y, cells).item()
            score *= BATCH / len(samples)
        if not math.isfinite(score):
            raise ValueError("Non-finite validation")
        print(f"epoch {epoch+1} training {total / steps:.5f} validation {score:.5f}")
        if score < best:
            best = score
            export(model, args.out / "export.json", args.pose)
        checkpoint = args.out / "partial.pt"
        torch.save(dict(epoch=epoch + 1, epochs=args.epochs, model=model.state_dict(), optimizer=opt.state_dict(),
                        fingerprint=fingerprint, best=best), checkpoint)
        checkpoint.replace(args.out / "last.pt")
        with (args.out / "epochs.jsonl").open("a") as f:
            f.write(json.dumps(dict(epoch=epoch+1, rate=rate, loss=total/steps, val=score, best=best)) + "\n")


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
    parser.add_argument("--pose", action="store_true")
    options = parser.parse_args()
    if (options.out.parent.parent / "train.lock").read_text() != str(os.getppid()):
        raise ValueError("Run under locator-train.mts with the local training monitor")
    fit(options)
