"""Supervised two-hand crop regressor with joint heatmaps and visibility estimates."""
import argparse
import hashlib
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from synthetic_fingers import HAND_POINTS, paired_view, read, read_points

CROP = 96
GRID = 32
SIDES = ("L", "R")


def load_rgb(path):
    with Image.open(path) as im:
        return np.asarray(im.convert("RGB"))


def hand_box(joints, shape):
    """Training/diagnostic target only. Include palm context and allow padded crops."""
    height, width = shape[:2]
    xy = joints[:, :2]
    lo, hi = xy.min(axis=0), xy.max(axis=0)
    cx, cy = (lo+hi)/2
    span = max(12., 1.35*max(hi-lo))
    return np.array([cx/width, cy/height, span/max(width, height)], np.float32)


def crop_image(rgb, box):
    height, width = rgb.shape[:2]
    cx, cy, span = box * [width, height, max(width, height)]
    span = max(8., span)
    origin = np.array([cx, cy]) - span/2
    transform = np.array([[span/CROP, 0, origin[0]], [0, span/CROP, origin[1]]])
    crop = cv2.warpAffine(rgb, transform, (CROP, CROP), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
                          borderMode=cv2.BORDER_REPLICATE)
    return crop, origin, span


def appearance(rgb):
    # Keep color boundaries and oriented edges, normalized for exposure.
    small = cv2.resize(rgb, (CROP, CROP), interpolation=cv2.INTER_AREA)
    color = cv2.resize(small, (18, 18), interpolation=cv2.INTER_AREA).astype(np.float32)
    color = (color-color.mean((0, 1))) / (color.std((0, 1))+12.)
    gray = cv2.cvtColor(small, cv2.COLOR_RGB2GRAY).astype(np.float32)
    gray = cv2.GaussianBlur(gray, (3, 3), .8)
    dx = cv2.Sobel(gray, cv2.CV_32F, 1, 0)
    dy = cv2.Sobel(gray, cv2.CV_32F, 0, 1)
    edges = np.stack([cv2.resize(np.maximum(v, 0), (16, 16), interpolation=cv2.INTER_AREA)
                      for v in (dx, -dx, dy, -dy)], axis=-1)
    edges /= edges.std()+16.
    return np.concatenate((color.ravel(), edges.ravel()))


def surface_patch(crop, xy):
    """Color and contour near the proposed joint, in normalized hand-crop pixels."""
    patch = cv2.getRectSubPix(crop, (29, 29), tuple(map(float, xy)))
    color = cv2.resize(patch, (9, 9), interpolation=cv2.INTER_AREA).astype(np.float32) / 60.
    lum = cv2.cvtColor(color, cv2.COLOR_RGB2GRAY)
    dx = cv2.Sobel(lum, cv2.CV_32F, 1, 0, ksize=3)
    dy = cv2.Sobel(lum, cv2.CV_32F, 0, 1, ksize=3)
    return np.concatenate([color.ravel(), dx.ravel(), dy.ravel()])


def surface_examples(crop, joints):
    xy = joints[:, :2] * (CROP/GRID)
    samples, states = [], []
    for j, (point, status) in enumerate(zip(xy, joints[:, 2], strict=True)):
        # Nearest distinct visible homologous joint provides a wrong-finger example.
        others = [k for k in range(j%4, len(joints), 4) if k != j and joints[k, 2] == 1
                  and np.linalg.norm(xy[k]-point) > 8]
        other = min(others, key=lambda k: np.linalg.norm(xy[k]-point)) if others else j
        samples.append([surface_patch(crop, point), surface_patch(crop, xy[other])])
        inside = np.all((point >= 0) & (point < CROP))
        states.append([int(status) if inside else -1, 0 if others else -1])
    return np.array(samples), np.array(states, np.int8)


def supported_surface(query, examples, labels):
    labels = labels.ravel()
    d = np.mean((examples.reshape(len(labels), -1)-query)**2, axis=1)
    positives, negatives = d[labels == 1], d[labels == 0]
    if len(positives) < 2 or not len(negatives):
        return False
    return np.partition(positives, 1)[1] < negatives.min()


def distance2(a, b):
    return np.maximum(0, (a*a).sum(1)[:, None] + (b*b).sum(1) - 2*np.einsum("ik,jk->ij", a, b)) / a.shape[1]


def basis(features):
    dist = distance2(features, features)
    # Local scale set using training images only.
    k = min(8, len(dist)-1)
    width = max(.015, float(np.median(np.partition(dist, k, axis=1)[:, k])))
    return np.exp(-dist / (2*width)), width


def ridge(kernel, targets):
    return np.linalg.solve(kernel + .05*np.eye(len(kernel), dtype=np.float32), targets)


def fit(args):
    cv2.setNumThreads(1)
    whole, boxes, hashes, seen, groups, views = [], [], [], set(), set(), set()
    local = {s: [] for s in SIDES}
    targets = {s: [] for s in SIDES}
    refs = {}
    surfaces = {s: [] for s in SIDES}
    for w in read(args.windows):
        if w["boundary"] != "synthetic":
            raise ValueError("Training requires paired synthetic landmarks")
        view = paired_view(w)
        views.add(view)
        groups.add(w["group"])
        path = args.paired / view
        if view not in refs:
            refs[view] = {r["frame"]: r for r in read(path/"labels.json")}
        rows = w["frames"]
        for i in np.linspace(0, len(rows)-1, min(args.samples, len(rows)), dtype=int):
            f = rows[i]["frame"]
            if (view, f) in seen:
                continue
            if len(seen) >= 256:
                raise ValueError("Pilot limited to 256 images")
            seen.add((view, f))
            rgb = load_rgb(path / f"{f:03}.png")
            hashes.append(hashlib.sha256(rgb).hexdigest())
            whole.append(appearance(rgb))
            hands = read_points(refs[view][f], HAND_POINTS).reshape(2, 20, 3)
            box_row = []
            for side, joints in zip(SIDES, hands, strict=True):
                box = hand_box(joints, rgb.shape)
                if args.whole_frame:
                    box = np.array([.5, .5, 1.], np.float32)
                crop, origin, span = crop_image(rgb, box)
                local[side].append(appearance(crop))
                truth = joints.copy()
                truth[:, :2] = (truth[:, :2]-origin) / span * GRID
                targets[side].append(truth)
                if args.verify_surface:
                    surfaces[side].append(surface_examples(crop, truth))
                box_row.extend(box)
            boxes.append(box_row)
    if len(whole) < 3:
        raise ValueError("Need at least three training images")
    whole = np.stack(whole)
    kernel, width = basis(whole)
    boxes = np.asarray(boxes, np.float32)
    mean = boxes.mean(0)
    result = dict(version=1, features=whole, width=width, box_bias=mean, boxes=ridge(kernel, boxes-mean),
                  groups=sorted(groups), views=sorted(views), fingerprints=hashes, whole_frame=args.whole_frame,
                  normalizer=ridge(kernel, np.ones(len(kernel), np.float32)))
    gy, gx = np.mgrid[:GRID, :GRID].astype(np.float32)
    for side in SIDES:
        feat, truth = np.stack(local[side]), np.stack(targets[side])
        kernel, width = basis(feat)
        vis = truth[:, :, 2]
        classes = np.stack([vis == k for k in (-1, 0, 1)], axis=-1).astype(np.float32)
        weights = np.zeros((len(feat), 20, GRID*GRID), np.float32)
        for j in range(20):
            good = vis[:, j] == 1
            if not good.any():
                continue
            xy = truth[good, j, :2]
            dist = (gx - xy[:, 0, None, None])**2 + (gy - xy[:, 1, None, None])**2
            maps = np.exp(-dist/(2*1.3**2)).reshape(len(xy), -1)
            weights[good, j] = ridge(kernel[np.ix_(good, good)], maps)
        if args.verify_surface:
            patches, labels = zip(*surfaces[side], strict=True)
            result[side+"_surfaces"] = np.stack(patches)
            result[side+"_surface_labels"] = np.stack(labels)
        result.update({side+"_features": feat, side+"_width": width,
                       side+"_normalizer": ridge(kernel, np.ones(len(kernel), np.float32)),
                       side+"_visibility": ridge(kernel, classes.reshape(len(feat), -1)),
                       side+"_maps": weights.reshape(len(feat), -1)})
    with args.model.open("xb") as fp:
        np.savez_compressed(fp, **result)


class CropPredictor:
    def __init__(self, path):
        cv2.setNumThreads(1)
        with np.load(path, allow_pickle=False) as data:
            if int(data["version"]) not in range(1, 11) or "box_bias" not in data:
                raise ValueError("Expected a model trained by joint_crops.py")
            if int(data["version"]) >= 2 and "ref_poses" not in data:
                raise ValueError("Incomplete joint reference model")
            if int(data["version"]) >= 3 and not {"ref_images", "mcp_hands", "mcp_cubes", "mcp_states", "mcp_cameras"} <= set(data.files):
                raise ValueError("Incomplete MCP visibility model")
            if int(data["version"]) >= 4 and not {"tip_images", "tip_poses", "tip_views", "tip_descriptors"} <= set(data.files):
                raise ValueError("Incomplete fingertip reference model")
            if int(data["version"]) >= 5 and not {"surface_parts", "surface_images", "surface_views"} <= set(data.files):
                raise ValueError("Incomplete finger surface model")
            if int(data["version"]) >= 6 and not {"extra_surface_images", "extra_surface_parts", "extra_surface_views"} <= set(data.files):
                raise ValueError("Incomplete supplemental finger surface model")
            for version, bank in ((7, "dorsal"), (8, "pad"), (9, "oblique"), (10, "paired")):
                keys = {f"{bank}_surface_{key}" for key in ("images", "parts", "views", "layouts", "orders")}
                if version >= 8:
                    keys.update(f"{bank}_surface_{key}" for key in ("directions", "descriptors", "fit_limit"))
                if int(data["version"]) >= version and not keys <= set(data.files):
                    raise ValueError(f"Incomplete {bank} finger surface model")
            self.data = dict(data)
        self.groups = set(self.data["groups"])
        self.views = set(self.data["views"])
        self.hashes = set(self.data["fingerprints"])
        self.root_visibility = None
        if int(self.data["version"]) >= 3:
            from joint_references import RootVisibility
            self.root_visibility = RootVisibility(self.data)
        self.surface_references = None
        self.extra_surface_references = None
        self.dorsal_surface_references = None
        self.pad_surface_references = None
        self.oblique_surface_references = None
        self.paired_surface_references = None
        if int(self.data["version"]) >= 5:
            from finger_surfaces import SurfaceReferences
            self.surface_references = SurfaceReferences(self.data)
            if int(self.data["version"]) >= 6:
                self.extra_surface_references = SurfaceReferences(self.data, "extra_surface_")
            if int(self.data["version"]) >= 7:
                self.dorsal_surface_references = SurfaceReferences(self.data, "dorsal_surface_")
            if int(self.data["version"]) >= 8:
                self.pad_surface_references = SurfaceReferences(self.data, "pad_surface_")
            if int(self.data["version"]) >= 9:
                self.oblique_surface_references = SurfaceReferences(self.data, "oblique_surface_")
            if int(self.data["version"]) >= 10:
                self.paired_surface_references = SurfaceReferences(self.data, "paired_surface_")
        self.tip_references = None
        if int(self.data["version"]) >= 4:
            from tip_references import TipReferences
            self.tip_references = TipReferences(self.data)
        self.references = None
        if "ref_images" in self.data:
            from joint_references import JointReferences
            self.references = JointReferences(self.data)

    def kernel(self, rgb, prefix):
        feat = appearance(rgb)[None, :]
        d = distance2(feat, self.data[prefix+"features"])[0]
        weights = np.exp(-d/(2*self.data[prefix+"width"]))
        # Normalize the response of a constant regression target. Limit extrapolation
        # outside the training distribution instead of forcing every crop to vote.
        scale = float(np.dot(weights, self.data[prefix+"normalizer"]))
        return weights / max(.40, scale)

    def refine_box(self, rgb, side, box):
        # Align a small neighborhood to hand appearances learned on the training set.
        # Displacements use the same physical pixel scale on both axes.
        height, width = rgb.shape[:2]
        step = .10*max(.05, box[2])*max(width, height) / np.array([width, height])
        offsets = np.array([(x, y) for y in (-2, 0, 2) for x in (-2, 0, 2)])
        def best(center, stride):
            candidates = np.tile(center, (len(offsets), 1))
            candidates[:, :2] += offsets*step*stride
            crops = [appearance(crop_image(rgb, b)[0]) for b in candidates]
            dist = distance2(np.stack(crops), self.data[side+"_features"]).min(axis=1)
            penalty = .03*np.sum(((candidates[:, :2]-box[:2]) / step)**2, axis=1)
            return candidates[np.argmin(dist / self.data[side+"_width"] + penalty)]
        return best(best(box, 1.), .5)

    def locate(self, rgb, boxes=None, *, tip_candidates=None):
        if boxes is None:
            weights = self.kernel(rgb, "")
            boxes = (np.einsum("i,ij->j", weights, self.data["boxes"]) + self.data["box_bias"]).reshape(2, 3)
            if not self.data["whole_frame"]:
                boxes = [self.refine_box(rgb, side, box) for side, box in zip(SIDES, boxes, strict=True)]
        points, states = [], []
        for side, box in zip(SIDES, boxes, strict=True):
            crop, origin, span = crop_image(rgb, box)
            w = self.kernel(crop, side+"_")
            vis = (np.einsum("i,ij->j", w, self.data[side+"_visibility"])).reshape(20, 3)
            maps = (np.einsum("i,ij->j", w, self.data[side+"_maps"])).reshape(20, GRID, GRID)
            for j, (scores, field) in enumerate(zip(vis, maps, strict=True)):
                state = ("unknown", "occluded", "visible")[scores.argmax()]
                point = None
                if state == "visible":
                    y, x = np.unravel_index(field.argmax(), field.shape)
                    v, u = np.mgrid[max(0,y-1):min(GRID,y+2), max(0,x-1):min(GRID,x+2)]
                    mass = np.maximum(field[v,u], 0)
                    if scores[2] >= .55 and field[y,x] >= .17 and mass.sum() > 0:
                        uv = np.array([np.average(u, weights=mass), np.average(v, weights=mass)])
                        xy = origin + uv/GRID*span
                        if np.all(xy >= 0) and np.all(xy < rgb.shape[1::-1]):
                            accepted = True
                            if side+"_surfaces" in self.data:
                                query = surface_patch(crop, uv*CROP/GRID)
                                accepted = supported_surface(query, self.data[side+"_surfaces"][:, j],
                                                             self.data[side+"_surface_labels"][:, j])
                            if accepted:
                                point = xy.round(3).tolist()
                    if point is None:
                        state = "unknown"
                points.append(point)
                states.append(state)
        if self.references is not None:
            for (side, j), point in self.references.registered_points(rgb).items():
                points[side*20+j] = point.round(3).tolist()
                states[side*20+j] = "visible"
        if self.root_visibility is not None:
            self.root_visibility.verify(rgb, points, states)
        if self.tip_references is not None:
            self.tip_references.locate(rgb, points, states, tip_candidates)
        return points, states, np.asarray(boxes).tolist()

    def observe(self, path, check_duplicate=False, *, tip_candidates=None):
        rgb = load_rgb(path)
        if check_duplicate and hashlib.sha256(rgb).hexdigest() in self.hashes:
            raise ValueError(f"Duplicate training image in evaluation: {path}")
        return self.locate(rgb, tip_candidates=tip_candidates)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("paired", "windows", "model"):
        parser.add_argument("--"+name, required=True, type=Path)
    parser.add_argument("--samples", type=int, choices=range(1, 5), default=3)
    parser.add_argument("--whole-frame", action="store_true", help="Matched whole-image control for crop ablation")
    parser.add_argument("--verify-surface", action="store_true", help="Check candidate against labeled local surfaces")
    parser.add_argument("--base-model", type=Path, help="Use a fitted crop model as the base for reference calibration")
    calibration = parser.add_mutually_exclusive_group()
    calibration.add_argument("--surface-parts", action="store_true", help="Calibrate visible finger surfaces on v4–v9 base models (v7 and later require distal tissue masks)")
    calibration.add_argument("--tip-contact", action="store_true", help="Attach fingertip references to a v3 model")
    calibration.add_argument("--mcp-occlusion", action="store_true", help="Calibrate a v2 model on labeled MCP occlusion views")
    args = parser.parse_args()
    if (args.mcp_occlusion or args.tip_contact or args.surface_parts) and not args.base_model:
        parser.error("Calibration requires --base-model")
    if args.base_model:
        if args.verify_surface or args.whole_frame:
            parser.error("--base-model inherits the fitted model’s crop and visibility settings")
        from joint_references import attach, attach_root_visibility
        if args.surface_parts:
            from finger_surfaces import attach_surfaces
            attach_surfaces(args)
        elif args.mcp_occlusion:
            attach_root_visibility(args)
        else:
            attach(args, fingertips=args.tip_contact)
    else:
        fit(args)
