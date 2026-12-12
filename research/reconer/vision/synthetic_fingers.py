"""Small RGB-only landmark baseline for the paired Blender U-layer dataset.

Train labelled RGB exemplars. Retrieve by whole-frame appearance, then register
a local RGB patch for each visible knuckle/tip. A saved model predicts a single
image without a frame number, view ID, cube pose, visibility mask or hand label.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image

SIZE = (120, 80)
DIGITS = ("L2", "L3", "R2", "R3")
POINTS = [(d[0], j) for d in DIGITS for j in ((5, 8) if d[1] == "2" else (9, 12))]
HAND_POINTS = [(side, j) for side in ("L", "R") for j in range(1, 21)]
CORE_INDICES = [HAND_POINTS.index(point) for point in POINTS]
PATCH = 3
SEARCH = 4


def read(path):
    return json.loads(Path(path).read_text())


def image(path):
    with Image.open(path) as source:
        size = np.array(source.size)
        rgb = np.asarray(source.convert("RGB").resize(SIZE, Image.Resampling.BOX))
    return rgb, size


def descriptor(rgb):
    grid = rgb.reshape(16, 5, 24, 5, 3).mean(axis=(1, 3), dtype=np.float32)
    grid -= grid.mean(axis=(0, 1))
    return (grid / (10 + grid.std(axis=(0, 1)))).ravel()


def paired_view(w, *, source=False):
    # Frozen pilot IDs end in the camera directory. It locates the image only.
    name = str(w.get("rgbView", w["id"].rsplit("/", 1)[-1]))
    if source and "handCrop" in w:
        name = str(w["handCrop"]["sourceView"])
    if not name.isascii() or not name.isdigit():
        raise ValueError(f"Expected a numeric camera directory for {w['id']}")
    return name


def read_points(row, layout=POINTS):
    return np.array([row["hands"][side][j][:3] for side, j in layout], dtype=np.float32)


def fit(args):
    windows = read(args.windows)
    frames, poses, seen, groups = [], [], set(), set()
    train_views = set()
    by_view = {}
    for w in windows:
        if w["boundary"] != "synthetic":
            raise ValueError("Only synthetic training windows are supported")
        view = paired_view(w)
        if args.views is not None and view not in args.views:
            continue
        train_views.add(view)
        if view not in by_view:
            by_view[view] = {r["frame"]: r for r in read(args.paired / view / "labels.json")}
        groups.add(w["group"])
        rows = w["frames"]
        for i in np.linspace(0, len(rows)-1, min(len(rows), args.samples), dtype=int):
            f = rows[i]["frame"]
            if (view, f) in seen:
                continue
            if len(frames) >= 256:
                raise ValueError("Pilot capacity is 256 exemplars; reduce samples per window")
            seen.add((view, f))
            rgb, size = image(args.paired / view / f"{f:03}.png")
            points = read_points(by_view[view][f], HAND_POINTS if args.hand_pose else POINTS)
            points[:, :2] *= SIZE / size
            poses.append(points)
            frames.append(rgb)
    if not frames:
        raise ValueError("Empty training set")
    with args.model.open("xb") as out:
        all_poses = np.stack(poses)
        extra = {"hand_poses": all_poses} if args.hand_pose else {}
        core = all_poses[:, CORE_INDICES] if args.hand_pose else all_poses
        np.savez_compressed(out, version=1, images=np.stack(frames), poses=core, **extra,
                            descriptors=np.stack([descriptor(rgb) for rgb in frames]), groups=sorted(groups), views=sorted(train_views))
    print(f"Saved {len(frames)} RGB exemplars from {len(groups)} training groups")


def register(ref, rgb, xy):
    # Reject border crops; search every offset using the same patch footprint.
    x, y = np.rint(xy).astype(int)
    radius = PATCH + SEARCH
    if not (radius <= x < SIZE[0]-radius and radius <= y < SIZE[1]-radius):
        return None
    target = rgb[y-radius:y+radius+1, x-radius:x+radius+1]
    patches = np.lib.stride_tricks.sliding_window_view(target, (2*PATCH+1, 2*PATCH+1), axis=(0, 1))
    source = ref[y-PATCH:y+PATCH+1, x-PATCH:x+PATCH+1].transpose(2, 0, 1)
    diff = patches.astype(np.int16) - source
    cost = np.abs(diff).mean(axis=(2, 3, 4))
    # Prefer a smaller displacement when several patches are visually identical.
    offsets = np.arange(-SEARCH, SEARCH+1)
    cost += 0.20 * np.hypot(offsets[:, None], offsets)
    dy, dx = np.unravel_index(np.argmin(cost), cost.shape)
    return xy + [dx-SEARCH, dy-SEARCH]


class Predictor:
    def __init__(self, path):
        with np.load(path, allow_pickle=False) as data:
            if int(data["version"]) != 1:
                raise ValueError("Unsupported RGB model version")
            self.images = data["images"]
            self.poses = data["poses"]
            self.hand_poses = data["hand_poses"] if "hand_poses" in data else None
            self.descriptors = data["descriptors"]
            self.groups = set(data["groups"].tolist())
            self.views = set(data["views"].tolist()) if "views" in data else set()
            self.fingerprints = {hashlib.sha256(im).digest() for im in self.images}

    def predict(self, path, check_duplicate=False, registration=None, full_hand=False):
        rgb, size = image(path)
        if check_duplicate and hashlib.sha256(rgb).digest() in self.fingerprints:
            raise ValueError(f"Duplicate training image in held-out set: {path}")
        diff = self.descriptors - descriptor(rgb)
        order = np.argsort(np.mean(diff * diff, axis=1), kind="stable")
        if registration is not None:
            poses = self.hand_poses if full_hand else self.poses
            if poses is None:
                raise ValueError("flow-prestroke requires a model fitted with --hand-pose")
            return registration.locate(self.images, poses, order[:8], rgb, size)
        neighbors = order[:5]
        points = []
        for j in range(len(POINTS)):
            locations = []
            for k in neighbors:
                x, y, visible = self.poses[k, j]
                if visible == 1:
                    point = register(self.images[k], rgb, np.array([x, y]))
                    if point is not None:
                        locations.append(point)
            if len(locations) < max(2, len(neighbors)//2+1):
                points.append(None)
                continue
            center = np.median(locations, axis=0)
            consensus = np.linalg.norm(locations-center, axis=1) <= 3
            if sum(consensus) < max(2, len(neighbors)//2+1):
                points.append(None)
                continue
            points.append((np.median(np.asarray(locations)[consensus], axis=0)*size/SIZE).round(3).tolist())
        return points


class FlowRegistration:
    """Warp visible training landmarks with RGB motion and verify the reverse match."""
    def __init__(self):
        try:
            import cv2
        except ModuleNotFoundError as exc:
            if exc.name != "cv2":
                raise
            raise SystemExit("Flow registration requires the vision project's 'registration' extra.") from exc
        self.cv = cv2
        cv2.setNumThreads(1)
        self.flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
        self.flow.setFinestScale(0)

    @staticmethod
    def sample(field, xy):
        x, y = xy
        height, width = field.shape[:2]
        if not (0 <= x < width-1 and 0 <= y < height-1):
            return None
        i, j = int(x), int(y)
        dx, dy = x-i, y-j
        return ((1-dy)*((1-dx)*field[j, i] + dx*field[j, i+1])
                + dy*((1-dx)*field[j+1, i] + dx*field[j+1, i+1]))

    def fields(self, ref, rgb):
        mono = self.cv.cvtColor(ref, self.cv.COLOR_RGB2GRAY)
        gray = self.cv.cvtColor(rgb, self.cv.COLOR_RGB2GRAY)
        return self.flow.calc(mono, gray, None), self.flow.calc(gray, mono, None)

    def transfer(self, source, ref, rgb, forward, reverse):
        displacement = self.sample(forward, source)
        if displacement is None:
            return None
        target = source + displacement
        backward = self.sample(reverse, target)
        if backward is None or np.linalg.norm(displacement + backward) > 1.25:
            return None
        if np.mean(np.abs(self.sample(ref, source) - self.sample(rgb, target))) > 22:
            return None
        return target

    def locate(self, images, poses, neighbors, rgb, size):
        votes = [[] for _ in range(poses.shape[1])]
        for k in neighbors:
            ref = images[k]
            forward, reverse = self.fields(ref, rgb)
            for j, (x, y, visible) in enumerate(poses[k]):
                if visible != 1:
                    continue
                target = self.transfer(np.array([x, y]), ref, rgb, forward, reverse)
                if target is not None:
                    votes[j].append(target)
        result = []
        for proposals in votes:
            if len(proposals) < 3:
                result.append(None)
                continue
            pts = np.asarray(proposals)
            distances = np.linalg.norm(pts[:, None, :] - pts[None, :, :], axis=2)
            support = distances <= 2.5
            best = support[np.argmax(support.sum(axis=1))]
            if best.sum() < max(3, len(proposals)//2+1):
                result.append(None)
                continue
            result.append((np.median(pts[best], axis=0)*size/SIZE).round(3).tolist())
        return result


def check_motion(rows, directory, max_gap, registration):
    """Suppress isolated inconsistent detections. Never propagate into a missing frame."""
    checks = [[[] for _ in POINTS] for _ in rows]
    previous = None
    for i, row in enumerate(rows):
        rgb, size = image(directory / f"{row['frame']:03}.png")
        if previous is not None and 0 < row["ptsMs"] - rows[i-1]["ptsMs"] <= max_gap:
            ref, ref_size = previous
            forward, reverse = registration.fields(ref, rgb)
            for j, (p, q) in enumerate(zip(rows[i-1]["rgbLandmarks"], row["rgbLandmarks"], strict=True)):
                if p is None or q is None:
                    continue
                p, q = np.asarray(p)*SIZE/ref_size, np.asarray(q)*SIZE/size
                for index, source, expected, inputs in (
                    (i, p, q, (ref, rgb, forward, reverse)),
                    (i-1, q, p, (rgb, ref, reverse, forward)),
                ):
                    target = registration.transfer(source, *inputs)
                    if target is not None:
                        checks[index][j].append(np.linalg.norm(target-expected) <= 2.5)
        previous = rgb, size
    for row, support in zip(rows, checks, strict=True):
        for j, matches in enumerate(support):
            if matches and not any(matches):
                row["rgbLandmarks"][j] = None
        row["fingers"] = fingers(row["rgbLandmarks"])


def fingers(points):
    return {digit: {"base": points[2*i], "tip": points[2*i+1]}
            for i, digit in enumerate(DIGITS) if all(p is not None for p in points[2*i:2*i+2])}


def infer(args):
    if args.method == "crop":
        from joint_crops import CropPredictor
        model = CropPredictor(args.model)
    else:
        model = Predictor(args.model)
    registration = FlowRegistration() if args.method.startswith("flow") or (args.method == "crop" and args.command == "windows") else None
    if args.command == "image":
        if args.method == "crop":
            points, states, boxes = model.observe(args.image)
            print(json.dumps({"handPoints": points, "states": states, "boxes": boxes,
                              "fingers": fingers([points[i] for i in CORE_INDICES])}))
            return
        points = model.predict(args.image, registration=registration)
        print(json.dumps({"points": points, "fingers": fingers(points)}))
        return
    if getattr(args, "cube_geometry", "provided") == "rgb" and args.method != "crop":
        raise ValueError("RGB cube geometry requires the crop window method")
    if getattr(args, "review_fingers", False) and not getattr(args, "review_poses", None):
        raise ValueError("Projected finger motion requires --review-poses")
    if getattr(args, "review_poses", None) and (args.method != "crop" or args.cube_geometry != "rgb"):
        raise ValueError("Review pose fusion requires crop RGB windows")
    if getattr(args, "joint_tracks", None):
        if not getattr(args, "review_fingers", False):
            raise ValueError("Joint trajectory review requires --review-fingers")
        if getattr(model, "oblique_surface_references", None) is None:
            raise ValueError("Joint trajectory review requires a v9 or later surface model")
        from knuckle_tracks import KnuckleReferences
        model.knuckle_references = KnuckleReferences(args.joint_tracks)
    if getattr(args, "pad_tracks", None):
        if not getattr(args, "joint_tracks", None):
            raise ValueError("Contact-position review requires --joint-tracks")
        from pad_track_contact import PadTrackReferences
        model.pad_track_references = PadTrackReferences(args.pad_tracks)
    if getattr(args, "contact_hypotheses", None):
        if not getattr(args, "pad_tracks", None):
            raise ValueError("Comparing contact hypotheses requires --pad-tracks")
        hypotheses = PadTrackReferences(args.contact_hypotheses)
        if hypotheses.neighbor_regions is None:
            raise ValueError("Contact hypotheses require paired driver and support surfaces")
        model.pad_track_references.contact_hypotheses = hypotheses
    if getattr(args, "fallback_contact_hypotheses", None):
        if not getattr(args, "contact_hypotheses", None):
            raise ValueError("Fallback pad calibration requires --contact-hypotheses")
        paths = args.fallback_contact_hypotheses
        if isinstance(paths, (str, Path)):
            paths = [paths]
        previous = model.pad_track_references
        for path in paths:
            fallback = PadTrackReferences(path)
            if fallback.neighbor_regions is None:
                raise ValueError("Fallback hypotheses require paired driver and support surfaces")
            previous.fallback_contact_hypotheses = fallback
            previous = fallback
    if getattr(args, "neighbor_tracks", None):
        if not getattr(args, "pad_tracks", None):
            raise ValueError("Neighbor finger review requires --pad-tracks")
        neighbor = PadTrackReferences(args.neighbor_tracks)
        if neighbor.neighbor_regions is None:
            raise ValueError("Neighbor calibration requires visible distal masks for the competing finger")
        model.pad_track_references.neighbor_references = neighbor
    hand_context = getattr(args, "review_hand_context", None)
    if hand_context is not None and not getattr(args, "pad_tracks", None):
        raise ValueError("Wide hand review requires --pad-tracks")
    windows = read(args.windows)
    if args.views is not None:
        windows = [w for w in windows if paired_view(w) in args.views]
    if not windows:
        raise ValueError("No selected validation windows")
    reference_path = getattr(args, "reference_onsets", None)
    if reference_path is not None:
        from sticker_onset import reference_intervals
        if args.cube_geometry != "rgb" or args.method != "crop":
            raise ValueError("Reviewed onsets require RGB geometry and the crop window method")
        references = reference_intervals(windows, read(reference_path))
    for w in windows:
        if w["group"] in model.groups:
            raise ValueError(f"Training group also appears in validation: {w['group']}")
        view = paired_view(w)
        crop = w.get("handCrop")
        w["trainingCamera"] = paired_view(w, source=True) in model.views
        if crop:
            if args.method != "crop" or getattr(args, "cube_geometry", None) != "rgb":
                raise ValueError("Prepared hand crops require the RGB crop window method")
            if any(r["sourceRgbHash"] in model.hashes for r in [*w["preFrames"], *w["frames"]]):
                raise ValueError(f"Duplicate source training image in evaluation: {w['id']}")
        if args.method in ("flow-prestroke", "crop"):
            from prestroke import analyze_window
            if w.get("boundary") == "coarse" and getattr(model, "surface_references", None) is None:
                raise ValueError("Coarse onset attribution requires a v5 surface model")
            if getattr(args, "cube_geometry", "provided") == "rgb":
                from sticker_onset import estimate_window
                estimate_window(w, args.paired/view, replace_geometry=True)
                w["cubeGeometrySource"] = "rgb-sticker-tracks"
                if getattr(args, "review_poses", None) is not None:
                    from review_layer import load_review, review_onset
                    fits = load_review(args.paired/view, w, args.review_poses)
                    review_onset(w, args.paired/view, fits)
                    if getattr(args, "review_fingers", False):
                        w["_reviewFits"] = {r["frame"]: r for r in fits}
                if reference_path is not None:
                    onset = w["turnOnset"]
                    onset.update(source="reviewed-onset", automaticFrames=onset["frames"],
                                 automaticSource=onset["source"], frames=references[w["id"]])
            else:
                w.pop("turnOnset", None)
                w.pop("cubeGeometrySource", None)
            if w.get("boundary") == "coarse":
                from sticker_onset import split_at_onset, supplied_onset
                if "turnOnset" not in w:
                    supplied_onset(w)
                split_at_onset(w)
            w.pop("jointContactGapAudit", None)
            w.pop("wideHandContactAudit", None)
            analyze_window(w, args.paired / view, model, registration, crop_observations=args.method == "crop")
            if hand_context is not None:
                from wide_hand_review import review_wide_hands
                review_wide_hands(w, args.paired/view, hand_context)
            w.pop("_reviewFits", None)
            if args.method == "crop":
                w["fingerSource"] = {1: "synthetic-rgb-joint-crops-v1", 2: "synthetic-rgb-joint-references-v2",
                                     3: "synthetic-rgb-mcp-visibility-v3", 4: "synthetic-rgb-tip-contact-v4",
                                     5: "synthetic-rgb-tip-contact-v4", 6: "synthetic-rgb-tip-contact-v4",
                                     7: "synthetic-rgb-tip-contact-v4", 8: "synthetic-rgb-tip-contact-v4",
                                     9: "synthetic-rgb-tip-contact-v4", 10: "synthetic-rgb-tip-contact-v4"}[int(model.data["version"])]
            continue
        for row in w["frames"]:
            # Discard previously measured fingers; retain the existing measured cube channel.
            path = args.paired / view / f"{row['frame']:03}.png"
            points = model.predict(path, check_duplicate=True, registration=registration)
            row["rgbLandmarks"] = points
            row["fingers"] = fingers(points)
        w["fingerSource"] = "synthetic-rgb-flow-v1" if registration else "synthetic-rgb-exemplars-v1"
        if args.method == "flow-motion":
            check_motion(w["frames"], args.paired / view, w["maxGapMs"], registration)
            w["fingerSource"] = "synthetic-rgb-flow-motion-v1"
    with args.output.open("x") as out:
        json.dump(windows, out, ensure_ascii=False, separators=(",", ":"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    for cmd in ("fit", "image", "windows"):
        mode = sub.add_parser(cmd)
        mode.add_argument("--model", type=Path, required=True)
        if cmd != "fit":
            methods = ("patch", "flow", "flow-motion", "flow-prestroke", "crop") if cmd == "windows" else ("patch", "flow", "crop")
            mode.add_argument("--method", choices=methods, default="patch")
        if cmd == "image":
            mode.add_argument("--image", type=Path, required=True)
        else:
            mode.add_argument("--paired", type=Path, required=True)
            mode.add_argument("--windows", type=Path, required=True)
            mode.add_argument("--views", nargs="+", help="Limit to these camera directories")
        if cmd == "fit":
            mode.add_argument("--hand-pose", action="store_true", help="Include four landmarks for each of ten digits")
            mode.add_argument("--samples", type=int, choices=range(1, 5), default=3)
        if cmd == "windows":
            mode.add_argument("--review-hand-context", type=Path,
                              help="Verify unresolved contacts with macOS Vision using the original RGB view directories")
            mode.add_argument("--cube-geometry", choices=("provided", "rgb"), default="provided")
            mode.add_argument("--review-poses", type=Path, help="Directory of timestamp- and RGB-matched browser pose exports")
            mode.add_argument("--review-fingers", action="store_true", help="Review finger trajectories with local layer motion and optional v10 paired references")
            mode.add_argument("--contact-hypotheses", type=Path, help="Compare unresolved pad tracks with role-swapped contact calibration")
            mode.add_argument("--fallback-contact-hypotheses", type=Path, action="append",
                              help="Additional camera calibration for unresolved contacts (repeat in priority order)")
            mode.add_argument("--neighbor-tracks", type=Path, help="Paired index and middle finger calibration for unresolved contacts")
            mode.add_argument("--pad-tracks", type=Path, help="Contact-position calibration for disputed or rejected pads")
            mode.add_argument("--joint-tracks", type=Path, help="Matched finger-joint trajectory calibration for occlusion review")
            mode.add_argument("--reference-onsets", type=Path,
                              help="Diagnostic only: JSON list of {id, frames: [lastBefore, firstTurned]}")
            mode.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if args.command == "fit":
        fit(args)
    else:
        infer(args)


if __name__ == "__main__":
    main()
