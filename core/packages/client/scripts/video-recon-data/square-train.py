"""Synthetic Square-1 pose, sticker and motion regression. Invoke with square-train.mts only."""
import argparse
import hashlib
import importlib.util
import json
import math
from pathlib import Path

import cv2
import numpy as np
import torch
from torch.nn import functional as F

# Reuse the worker-compatible convolution layout and quantization path.
spec = importlib.util.spec_from_file_location("locator", Path(__file__).with_name("locator-train.py"))
locator = importlib.util.module_from_spec(spec)
spec.loader.exec_module(locator)
N, BATCH, STEPS = 64, 48, 110
BASE = np.array([[25, 24, 27], [18, 197, 67], [213, 13, 32],
                 [235, 234, 233], [30, 82, 203], [251, 112, 17]], np.float32)


class Scenes:
    """Tilt about the cut normal is separate for each physical middle slab.

    Coordinates are in the /sim chart. The camera looks across the table,
    so the turning half is on the image's left when the puzzle is upright.
    """
    def __init__(self, data, burst=False):
        self.burst = burst
        slots = data["slots"]
        self.vertices = np.array([
            [s["center"], s["normal"], *s["vertices"]] + [s["vertices"][0]] * (12 - len(s["vertices"]))
            for s in slots], np.float32)
        self.right = np.zeros(len(slots), np.float32)
        self.right[data["right"]] = 1
        self.level = np.minimum(np.arange(len(slots)) // 60, 2)
        self.states = np.array([r["state"] for r in data["records"]], np.int16)
        # One angular unit belongs to an edge, or to one of two sides of
        # the same corner. Bottom slots wind opposite to top slots.
        k = np.arange(24) * 5
        prev = (k // 60) * 60 + ((k - 5) % 60)
        edge = self.states[:, k] < 6
        corner = self.states[:, k + 2] < 6
        self.cap = np.where(edge, k, np.where(corner, k + 2, prev + 2))
        self.sides = np.where(edge, k + 1, np.where(corner, k + 3 + (k >= 60), prev + 3 + (k < 60)))
        self.corner = corner
        self.angles = np.array([[-r["top"], r["bot"], 0] for r in data["records"]], np.float32) * (np.pi / 6)
        self.flags = np.array([[r["cut"], r["cube"], r["upright"]] for r in data["records"]], np.float32)
        if not np.isfinite(self.angles).all():
            raise ValueError("Missing physical turn amount")

    def sequence(self, rng, n, training=True):
        # Four consecutive tracked views form one 2 by 2 patch. Keep the
        # camera, illumination, state and occluders correlated within it.
        seed = rng.integers(1 << 32)
        out = np.empty((n, N, N, 3), np.uint8)
        for k in range(4):
            im, labels = self.batch(np.random.default_rng(seed), n, training, k)
            y, x = divmod(k, 2)
            for i in range(n):
                out[i, y*32:y*32+32, x*32:x*32+32] = cv2.resize(im[i], (32, 32), interpolation=cv2.INTER_AREA)
        return out, labels

    def batch(self, rng, n, training=True, instant=None):
        # Keep whole sixteen-step walks disjoint between training and validation.
        split = len(self.states) - 512
        row = rng.integers(0, split, n) if training else rng.integers(split, len(self.states), n)
        state = self.states[row]
        # Discard correlations between neighbouring pieces and target hue
        # where a colour is being trained, e.g. solved orientation at depth 0.
        random_hue = rng.random((n, 1)) < (.38 if instant is None else .15)
        side = (state == 1) | (state == 2) | (state == 4) | (state == 5)
        random_side = rng.choice([1, 2, 4, 5], size=state.shape)
        state = np.where(side & random_hue & (np.arange(132) < 120), random_side, state)
        random_cap = rng.choice([0, 3], size=state.shape)
        state = np.where(((state == 0) | (state == 3)) & random_hue, random_cap, state)
        active = state < 6
        cut, cube, upright = self.flags[row].T
        progress = np.where(rng.random(n) < .64, 0, rng.uniform(.02, .98, n))
        phase = np.pi * progress * cut * rng.choice([-1, 1], n)
        # Displace the camera and its crop independently of move and phase.
        motion = instant is not None
        burst = self.burst and motion
        yaw_mean, yaw_sd = (-.18, .33) if burst else (-.10, .37) if motion else (-.03, .34)
        tilt_mean, tilt_sd = (-.49, .78) if burst else (-.31, .79) if motion else (-.40, .78)
        yaw = np.clip(rng.normal(yaw_mean, yaw_sd, n), -1.23, 1.23)
        roll = np.clip(rng.normal(0, .33, n), -.99, .99)
        tilt = np.clip(rng.normal(tilt_mean, tilt_sd, n), -1.92, 1.92)
        scale = (10 if motion else 11) * np.exp(np.clip(rng.normal(0, .14 if motion else .135, n), -.34, .37))
        dx, dy = np.clip(rng.normal(0, 4.2 if motion else 3.9, (2, n)), -13, 13)
        p = rng.uniform(.007, .060, n)
        if instant is not None:
            direction = rng.choice([-1, 1], n)
            offset = rng.uniform(-2.75, 2.75, n)
            start, stop = (.94, 3.8) if burst else (1.1, 4.7)
            duration = rng.uniform(start, stop, n) + rng.uniform(0, 2, n) * (1 - cut)
            progress4 = np.clip((np.arange(4)[:, None] - 1.5 - offset) / duration + .5, 0, 1)
            progress4 = progress4 ** 2 * (3 - 2 * progress4)
            progress = progress4[instant]
            phase = np.pi * progress * cut * direction
            start, stop = (.66, 1.96) if burst else (.82, 1.84)
            swing = np.where(rng.random(n) < .78, rng.uniform(start, stop, n), rng.uniform(-.4, .8, n))
            shift = (progress - .5) * direction
            t = instant - 1.5
            if burst:
                tilt = np.clip(.84 * tilt - cut * swing * shift + (1 - cut) * shift * rng.normal(0, 1.4, n), -2.2, 2.2)
                # Whole-puzzle inspections produce high image motion without a slash.
                inspect = (1 - cut) * (rng.random(n) < .27)
                tilt += inspect * direction * np.sin(progress * np.pi) * rng.uniform(1.35, 2.65, n)
            else:
                tilt = np.clip(.63 * tilt - cut * swing * shift + (1 - cut) * shift * rng.normal(0, 1.14, n), -1.97, 1.97)
            roll = .82 * roll + np.sin(progress * np.pi) * rng.normal(0, .28, n) + t * rng.normal(0, .052, n)
            yaw += t * rng.normal(0, .084, n)
            dx += t * rng.normal(0, 1.2, n) + rng.normal(0, 1.1, (4, n))[instant]
            dy += t * rng.normal(0, 1.3, n) + rng.normal(0, 1.4, (4, n))[instant]
            scale *= np.exp(rng.normal(0, .03, (4, n))[instant])
        delta = phase + np.pi * (state[:, 120] > 5)
        turn = self.angles[row][:, self.level] * progress[:, None]
        if burst:
            # Adjacent layer turns may already be in view during a rapid burst.
            t = instant - 1.5 - offset
            before = np.minimum(0, t + duration * .5)
            after = np.maximum(0, t - duration * .5)
            drift = rng.normal(0, .57, (2, n, 3))
            drift[:, :, 2] = 0
            slotted = np.where((self.right != 0) & (self.level < 2), 1 - self.level, self.level)
            prior = np.clip(before[:, None] * drift[0][:, self.level], -1.9, 1.9)
            tail = np.clip(after[:, None] * drift[1][:, slotted], -1.9, 1.9)
            turn += cut[:, None] * (prior + tail * (1 - 2 * self.right))
        angles = tilt[:, None] + phase[:, None] * self.right
        # First rotate independent layers, then express coordinates in the
        # seam basis. The slicing axis is tilted 15 degrees in the xz plane.
        t = turn + np.pi / 12
        c, s = np.cos(t), np.sin(t)
        ca, sa = np.cos(angles), np.sin(angles)
        cy, sy = np.cos(yaw)[:, None], np.sin(yaw)[:, None]
        cr, sr = np.cos(roll)[:, None], np.sin(roll)[:, None]
        matrix = np.empty((n, len(self.right), 3, 3), np.float32)
        for i, (x, y, z) in enumerate([(c, 0, -s), (0, 1, 0), (s, 0, c)]):
            v, w = y * ca - z * sa, z * ca + y * sa
            u = -cy * x - sy * w
            matrix[:, :, i, 0] = cr * u - sr * v
            matrix[:, :, i, 1] = -sr * u - cr * v
            matrix[:, :, i, 2] = sy * x - cy * w
        transformed = self.vertices @ matrix
        facing = transformed[:, :, 1, 2] - p[:, None] * (self.vertices[:, 0] * self.vertices[:, 1]).sum(-1)
        active &= facing > .025
        points = transformed[:, :, 2:]
        coords = points[:, :, :, :2] * (scale[:, None, None] / (1 - p[:, None, None] * points[:, :, :, 2]))[:, :, :, None]
        coords += np.stack([dx, dy], axis=1)[:, None, None, :] + (N - 1) / 2
        centers = np.stack([transformed[:, :, 0, 0], transformed[:, :, 0, 1]], axis=2)
        centers *= (scale[:, None] / (1 - p[:, None] * transformed[:, :, 0, 2]))[:, :, None]
        centers += np.stack([dx, dy], axis=1)[:, None, :] + (N - 1) / 2
        inset = rng.uniform(-.145 if motion else -.135, -.013 if motion else .022, (n, 1, 1, 1))
        polygons = np.rint((coords + (centers[:, :, None] - coords) * inset) * 8).astype(np.int32)
        depth = transformed[:, :, 0, 2]
        labels = np.stack([
            dx / 9, dy / 9, np.log(scale / 10) * 3, yaw, roll, np.sin(tilt), np.cos(tilt),
            np.sin(tilt + delta), np.cos(tilt + delta), np.sin(delta), np.cos(delta),
            np.sin(2 * delta), np.cos(2 * delta), np.sin(2 * tilt), np.cos(2 * tilt),
            np.sin(2 * (tilt + delta)), np.cos(2 * (tilt + delta)), cube, upright * (1 - random_hue[:, 0]), np.ones(n),
        ], axis=1).astype(np.float32)
        colors = BASE + rng.normal(0, 11, (n, 6, 3))
        if instant is not None:
            swap = rng.random(n) < .30
            colors[swap] = colors[swap][:, [0, 4, 5, 3, 1, 2]]
        dark = 75 if burst else 56 if motion else 44
        colors[:, 0, :] = rng.uniform(4 if motion else 3, dark, (n, 1)) + rng.normal(0, 6, (n, 3))
        colors *= rng.uniform(.81, 1.19, (n, 1, 1)) * rng.uniform(.9, 1.11, (n, 1, 3))
        color = colors[np.arange(n)[:, None], np.minimum(state, 5)]
        color *= (.77 + .23 * np.maximum(0, facing) + rng.uniform(-.065, .15, facing.shape))[:, :, None]
        color += rng.normal(0, 6, color.shape) + rng.exponential(7, (*facing.shape, 1))
        if burst:
            # Bright indoor lamps are seen most strongly on glossy dark caps.
            glint = rng.uniform(.44, 1.04, (n, 1))
            shine = np.exp(-((facing - glint) / rng.uniform(.05, .26, (n, 1))) ** 2)
            shine *= rng.uniform(0, 192, (n, 1))
            color += (shine * (state == 0))[:, :, None]
        color = color.clip(0, 255).astype(np.uint8)
        images = np.empty((n, N, N, 3), np.uint8)
        area = np.zeros((n, 132), np.float32)
        for i in range(n):
            im = images[i]
            # Dark clothing, light tables and coloured backdrops.
            level = rng.choice([10, 18, 24, 34, 51, 112, 200] + ([225, 245] if burst else []))
            pattern = rng.normal(level, rng.uniform(2, 24), (4, 4, 3)).clip(0, 255).astype(np.uint8)
            cv2.resize(pattern, (N, N), dst=im)
            if rng.random() < .38:
                y = int(rng.integers(43, 64))
                cv2.rectangle(im, (0, y), (N, N), rng.choice(
                    [[211, 122, 44], [111, 114, 120], [34, 43, 87], [76, 53, 22]]).tolist(), -1)
                for _ in range(7):
                    uv = (int(rng.integers(N)), int(rng.integers(y, N)))
                    cv2.ellipse(im, uv, (10, 2), 10, 0, 360, rng.integers(10, 245, 3).tolist(), 1)
            skin = np.array([218, 156, 122]) * rng.uniform(.58 if burst else .55, 1.26 if burst else 1.17)
            skin += rng.uniform(-22, 22, 3)
            if rng.random() < .7:
                for sign in [-1, 1]:
                    cv2.ellipse(im, (int(32 + sign * 24), int(34 + rng.normal(0, 6))), (24, 13),
                                rng.normal(0, 20), 0, 360, (skin * .68).tolist(), -1)
            imask = np.full((N, N), 255, np.uint8)
            if rng.random() > .03:
                idx = np.flatnonzero(active[i])
                hull = cv2.convexHull(polygons[i, idx].reshape(-1, 2))
                base = int(rng.choice([15, 24, 48, 111]))
                cv2.fillConvexPoly(im, hull, (base, base, base), shift=3)
                for k in idx[np.argsort(depth[i, idx])]:
                    cv2.fillConvexPoly(im, polygons[i, k], color[i, k].tolist(), shift=3)
                    cv2.fillConvexPoly(imask, polygons[i, k], int(k), shift=3)
                if rng.random() < (.28 if motion else .40):
                    j = rng.choice(idx)
                    point = tuple(np.rint(centers[i, j]).astype(int))
                    cv2.ellipse(im, point, (int(rng.integers(2, 8)), 1), rng.normal(0, 32), 0, 360, (225, 225, 225), -1)
            else:
                labels[i] = 0
            if rng.random() < (.95 if burst else .89):
                for sign in [-1, 1]:
                    angle = rng.normal(0, 15)
                    start = rng.uniform(-15, 0)
                    for j in range(rng.integers(1, 5)):
                        reach = rng.uniform(.12, .56) if burst else rng.uniform(.19, .60)
                        center = (int(dx[i] + 32 + sign * scale[i] * (reach * 4 + 1.13)),
                                  int(dy[i] + 32 + start + 8 * j))
                        finger = (int(scale[i] * rng.uniform(1.1, 1.95)), int(rng.integers(3, 6)))
                        rgb = np.clip(skin + rng.normal(0, 9, 3), 0, 255).tolist()
                        cv2.ellipse(im, center, finger, angle, 0, 360, rgb, -1, cv2.LINE_AA)
                        cv2.ellipse(imask, center, finger, angle, 0, 360, 255, -1)
            if rng.random() < (.95 if burst else .88):
                blur = rng.uniform(.40, 1.43) if burst else rng.uniform(.38, 1.25)
                cv2.GaussianBlur(im, (5, 5), blur, dst=im)
            area[i] = np.bincount(imask.ravel(), minlength=256)[:132] / scale[i] ** 2
        if instant is not None:
            valid = labels[:, 19]
            amount = progress4[-1] - progress4[0]
            peak = np.exp(-offset ** 2 / 1.8) * valid
            angular = self.angles[row] * (amount / np.pi)[:, None]
            parity = (state[:, 120] < 6) * 2 - 1
            return images, np.stack([
                cut * peak, cut * valid * amount, cut * direction * valid * amount,
                parity * np.cos(cut * np.pi * progress4[0]) * valid,
                parity * np.cos(cut * np.pi * progress4[-1]) * valid,
                -angular[:, 0] * valid, angular[:, 1] * valid,
                np.abs(angular[:, 0]) * valid, np.abs(angular[:, 1]) * valid,
                (1 - cut) * peak, valid, np.abs(tilt) * valid,
            ], axis=1).astype(np.float32)
        sides, cap = self.sides[row], self.cap[row]
        grid = np.arange(n)[:, None]
        side_id = np.array([-1, 0, 1, -1, 2, 3])[state[grid, sides]]
        face_id = state[grid, cap] == 3
        side_visible = np.clip(area[grid, sides] / .44, 0, 1)
        face_visible = np.clip(area[grid, cap] / .53, 0, 1)
        stickers = np.stack([side_id, face_id, side_visible, face_visible, self.corner[row]], axis=-1)
        # Predict the colours at the current positions. Training a moving
        # view against its original positions would teach impossible labels.
        src = np.arange(24)
        layer = src // 12
        direction = np.where(layer == 0, -1, 1)
        displacement = np.rint(turn[:, layer * 60] * (6 / np.pi) * direction).astype(np.int32)
        dst = 12 * layer + (src + displacement) % 12
        exchanged = (np.abs(phase[:, None]) > np.pi / 2) & (src >= 6) & (src < 18)
        dst = np.where(exchanged, (src % 6) + np.where(layer == 0, 12, 6), dst)
        if not np.all(np.sort(dst, axis=1) == src):
            raise ValueError("Expected one physical location per angular unit")
        current = np.empty_like(stickers)
        current[grid, dst] = stickers
        starts = current[:, :, 4].reshape(n, 2, 12)
        labels[:, 17] = (starts == np.roll(starts, 3, axis=2)).all(axis=(1, 2))
        labels[:, 18] = (current[:, :, 1] == layer).all(axis=1)
        labels[:, 17:19] *= labels[:, 19:20]
        return images, np.concatenate([labels, current.reshape(n, -1)], axis=1).astype(np.float32)


def fit(args):
    cv2.setNumThreads(1)
    torch.set_num_threads(3)
    torch.set_num_interop_threads(1)
    torch.manual_seed(args.seed)
    cfg = args.out / "geometry.json"
    if args.burst and not args.motion:
        raise ValueError("--burst requires --motion")
    data = Scenes(json.loads(cfg.read_text()), args.burst)
    fingerprint = hashlib.sha256(cfg.read_bytes() + Path(__file__).read_bytes() +
                                 Path(locator.__file__).read_bytes() + bytes([args.motion, args.burst])).hexdigest()
    print("PyTorch", torch.__version__, "OpenCV", cv2.__version__, "device", args.device, "states", len(data.states))
    device = torch.device(args.device)
    model = locator.network(True)
    if args.motion:
        model[-1] = torch.nn.Conv2d(96, 12, 1)
    else:
        model[-4] = torch.nn.Conv2d(64, 144, 2, stride=2, bias=False)
        model[-3] = torch.nn.BatchNorm2d(144)
        model[-1] = torch.nn.Conv2d(144, 20 + 24 * 8, 1)
    model = model.to(device)
    opt = torch.optim.AdamW(model.parameters(), lr=.0022, weight_decay=.0004)
    start, best = 0, math.inf
    if args.resume:
        row = torch.load(args.resume, map_location="cpu", weights_only=True)
        if row["fingerprint"] != fingerprint or row["epochs"] != args.epochs:
            raise ValueError("Changed training inputs")
        model.load_state_dict(row["model"])
        opt.load_state_dict(row["optimizer"])
        start, best = row["epoch"], row["best"]
        (args.out / "export.json").write_bytes(args.resume.with_name("export.json").read_bytes())
    valid_rng = np.random.default_rng(args.seed + 1)
    generate = data.sequence if args.motion else data.batch
    size, count = (32, 76) if args.motion else (BATCH, STEPS)
    valid = [generate(valid_rng, size, False) for _ in range(8)]
    (args.out / "check.rgb").write_bytes(np.concatenate([a for a, _ in valid]).tobytes())
    (args.out / "check.json").write_text(json.dumps(np.concatenate([b for _, b in valid]).tolist()))
    preview = np.vstack([np.hstack(list(v[0][:12])) for v in valid])
    cv2.imwrite(str(args.out / "samples.png"), cv2.cvtColor(preview, cv2.COLOR_RGB2BGR))
    weights = torch.tensor([2, 2, 1.5, 1.45, 1.45, 1, .88, .5, .5, .38, .75,
                            .18, .35, .36, .36, .14, .14, .24, .22, .3], device=device)
    if args.motion:
        weights = torch.tensor([3.8, 2.5, 1.35, .24, .24, .22, .22, .46, .46, .72, .17, .22] if args.burst else
                               [3.1, 2.1, 1, .23, .23, .42, .42, .65, .65, .8, .17, .25], device=device)

    def objective(batch):
        images, labels = batch
        x = torch.from_numpy(images).to(device).permute(0, 3, 1, 2) / 127.5 - 1
        target = torch.from_numpy(labels).to(device)
        pred = model(x)[:, :, 0, 0]
        if args.motion:
            return (F.smooth_l1_loss(pred, target, reduction="none", beta=.28) * weights).sum(dim=1).mean()
        regression = (F.smooth_l1_loss(pred[:, :20], target[:, :20], reduction="none", beta=.3) * weights).sum(dim=1).mean()
        logits = pred[:, 20:].reshape(-1, 8)
        side, cap, seen, visible, corner = target[:, 20:].reshape(-1, 5).T
        def bce(value, truth):
            return F.binary_cross_entropy_with_logits(value, truth, reduction="none")
        entropy = (F.cross_entropy(logits[:, :4], side.long(), reduction="none") * seen).mean()
        entropy += (bce(logits[:, 4], cap) * visible).mean()
        entropy += .44 * (bce(logits[:, 5], seen) + bce(logits[:, 6], visible)).mean()
        entropy += .3 * (bce(logits[:, 7], corner) * torch.maximum(seen, visible)).mean()
        return regression + 7.8 * entropy

    for epoch in range(start, args.epochs):
        lr = .00010 + .0026 * (.5 + .5 * math.cos(math.pi * epoch / args.epochs))
        rng = np.random.default_rng([args.seed, epoch, 37])
        for group in opt.param_groups:
            group["lr"] = lr
        losses = []
        model.train()
        for _ in range(count):
            opt.zero_grad(set_to_none=True)
            loss = objective(generate(rng, size))
            loss.backward()
            opt.step()
            losses.append(loss.detach())
        model.eval()
        with torch.no_grad():
            score = torch.stack([objective(batch) for batch in valid]).mean().item()
        val = torch.stack(losses).mean().item()
        if not math.isfinite(score + val):
            raise ValueError("Non-finite loss")
        if score < best:
            best = score
            locator.export(model, args.out / "export.json", True)
        print(f"epoch {epoch + 1} training {val:.5f} validation {score:.5f}")
        checkpoint = args.out / "partial.pt"
        torch.save(dict(epoch=epoch + 1, epochs=args.epochs, model=model.state_dict(), optimizer=opt.state_dict(),
                        fingerprint=fingerprint, best=best), checkpoint)
        checkpoint.replace(args.out / "last.pt")
        with (args.out / "epochs.jsonl").open("a") as log:
            log.write(json.dumps(dict(epoch=epoch + 1, rate=lr, loss=val, val=score, best=best)) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    parser.add_argument("device", choices=["cpu", "mps"])
    parser.add_argument("seed", type=int)
    parser.add_argument("epochs", type=int)
    parser.add_argument("--resume", type=Path)
    parser.add_argument("--motion", action="store_true")
    parser.add_argument("--burst", action="store_true")
    fit(parser.parse_args())
