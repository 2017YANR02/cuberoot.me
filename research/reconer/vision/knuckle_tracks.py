"""Cross-check a measured pad trajectory against pre-turn finger articulation in matched RGB references."""

import argparse
import hashlib
from pathlib import Path

import cv2
import numpy as np

from finger_surfaces import PART_IDS, pad_view_descriptor, sample_surface
from joint_crops import load_rgb
from synthetic_fingers import DIGITS, SIZE, image, paired_view, read
from tip_references import tip_features

# Two approach exposures, a seated exposure and the last exposure before the turn.
OFFSETS = (-3, -2, -1, 0, 1, 2)


def contact_frames(window):
    timing = window["turnOnset"]
    a, b = timing["frames"]
    exposures = timing.get("sourceExposureFrames")
    if exposures is None:
        return [a + offset for offset in OFFSETS]
    if b not in exposures or b != a + 1:
        return []
    i = exposures.index(b)
    if i < 4 or i + 1 >= len(exposures):
        return []
    # Use the last displayed copy before each transition into the next exposure.
    return [f - 1 for f in exposures[i - 3:i + 1]] + exposures[i:i + 2]


def training_sequences(manifest, annotations, directory, hashes):
    labels = {r["id"]: r for r in read(annotations)}
    for w in read(manifest):
        if w["boundary"] != "synthetic" or not w.get("cameraGroup"):
            raise ValueError("Expected labelled synthetic calibration views")
        label = labels[w["id"]]
        folder = directory / paired_view(w)
        rows = read(folder / "labels.json")
        indices = {r["frame"]: i for i, r in enumerate(rows)}
        frames = [label["onset"][0] + offset for offset in OFFSETS]
        seq, masks, joints_by_frame = [], [], []
        with np.load(folder / "frontmost.npz", allow_pickle=False) as bank:
            front = bank["mask"]
            for f in frames:
                rgb = load_rgb(folder / f"{f:03d}.png")
                hashes.add(hashlib.sha256(rgb).hexdigest())
                idx = indices[f]
                if front[idx].shape != rgb.shape[:2]:
                    raise ValueError("Calibration image and tissue dimensions differ")
                mask = np.zeros_like(front[idx], np.uint8)
                for i, part in enumerate(PART_IDS, 1):
                    mask[front[idx] == part] = i
                points = []
                for digit in DIGITS:
                    start = 5 if digit[1] == "2" else 9
                    xyv = np.float32(rows[idx]["hands"][digit[0]][start : start + 4])[:, :3].copy()
                    xyv[:, :2] = (xyv[:, :2] + 0.5) * SIZE / np.array(rgb.shape[1::-1]) - 0.5
                    points.append(xyv)
                seq.append(image(folder / f"{f:03d}.png")[0])
                masks.append(cv2.resize(mask, SIZE, interpolation=cv2.INTER_NEAREST_EXACT))
                joints_by_frame.append(points)
        yield seq, masks, joints_by_frame, w["cameraGroup"], DIGITS.index(label["driver"]) + 1, w["group"]


def calibration_data(manifests, annotations, directories):
    images, parts, joints, cameras, drivers = [], [], [], [], []
    hashes, groups = set(), set()
    for manifest, labels, directory in zip(manifests, annotations, directories, strict=True):
        for sequence, tissue, landmarks, camera, driver, group in training_sequences(
            manifest, labels, directory, hashes
        ):
            images.append(sequence)
            parts.append(tissue)
            joints.append(landmarks)
            cameras.append(camera)
            drivers.append(driver)
            groups.add(group)
    for name in set(cameras):
        if {d for cam, d in zip(cameras, drivers) if cam == name} != {1, 2, 3, 4}:
            raise ValueError("Each calibration view needs both hands and both roles")
    if len(set(cameras)) < 2:
        raise ValueError("Need independent camera views")
    return dict(
        format=1,
        images=images,
        parts=parts,
        joints=joints,
        cameras=cameras,
        drivers=drivers,
        hashes=sorted(hashes),
        groups=sorted(groups),
    )


def calibrate(manifests, annotations, directories, output):
    data = calibration_data(manifests, annotations, directories)
    with output.open("xb") as stream:
        np.savez_compressed(stream, **data)


def joint_regions(points, mask):
    """Visible finger material near a knuckle; the joint center itself may be occluded."""
    region = np.zeros_like(mask)
    for code, digit in enumerate(points, 1):
        disk = np.zeros_like(mask)
        for x, y, visible in digit[:3]:
            if visible >= 0 and 0 <= x < SIZE[0] and 0 <= y < SIZE[1]:
                cv2.circle(disk, (round(x), round(y)), 5, 1, -1)
        region[(disk > 0) & (mask == code)] = code
    return region


def displacements(first, last, reg):
    """Two-way tissue motion in analysis pixels, with the observed cube translation removed."""
    fw, bw = reg.fields(first, last)
    y, x = np.indices(first.shape[:2], dtype=np.float32)
    grid = np.stack((x, y), axis=2)
    dst = grid + fw
    cycle = np.linalg.norm(fw + cv2.remap(bw, dst, None, cv2.INTER_LINEAR), axis=2)
    photo = cv2.absdiff(cv2.remap(last, dst, None, cv2.INTER_LINEAR), first).mean(2)
    ok = ((dst >= 0) & (dst < np.array(SIZE) - 1)).all(2) & (cycle < 0.85) & (photo < 18)
    h, s, v = cv2.cvtColor(first, cv2.COLOR_RGB2HSV).transpose(2, 0, 1)
    cube = (
        ok & (np.abs(x - SIZE[0] / 2) < 22) & (np.abs(y - SIZE[1] / 2) < 20) & (s > 90) & (v > 40) & (h > 32)
    )
    if cube.sum() < 15:
        return None
    shift = np.median(fw[cube], axis=0)
    return fw - shift, ok, shift


def track_pad(images, chain, reg):
    xy = np.float32(chain["intervals"][0]["start"])
    if xy.ndim != 2 or xy.shape[1] != 2 or len(xy) < 5:
        return None
    tracks = [xy]
    valid = np.ones(len(xy), bool)
    for t in (3, 2, 1):
        back, forth = reg.fields(images[t], images[t - 1])
        earlier = xy + sample_surface(back, xy)
        cycle = np.linalg.norm(earlier + sample_surface(forth, earlier) - xy, axis=1)
        color = np.abs(
            sample_surface(images[t - 1], earlier).astype(float) - sample_surface(images[t], xy)
        ).mean(1)
        skin = sample_surface(tip_features(images[t - 1], preserve_edges=True)[:, :, 0], earlier)
        valid &= (
            ((earlier >= 0) & (earlier < np.array(SIZE) - 1)).all(1)
            & (cycle < 0.75)
            & (color < 17)
            & (skin > 0.4)
        )
        tracks.append(earlier)
        xy = earlier
    if valid.sum() < max(5, 0.5 * len(valid)):
        return None
    return [xy[valid] for xy in reversed(tracks)]


class KnuckleReferences:
    def __init__(self, path):
        with np.load(path, allow_pickle=False) as bank:
            if int(bank["format"]) != 1:
                raise ValueError("Unsupported knuckle references")
            self.images, self.parts, self.joints, self.cameras, self.drivers = (
                bank[k] for k in ("images", "parts", "joints", "cameras", "drivers")
            )
            self.hashes, self.groups = set(bank["hashes"]), set(bank["groups"])
        self.descriptors = np.stack([pad_view_descriptor(seq[0]) for seq in self.images])
        self.motion = {}
        self.regions = {}

    def measure(self, i, frames, query, tracks, reg):
        source = self.images[i]
        role = int(self.drivers[i])
        cost = []
        tissue = []
        excursions = []
        origin_points = []
        for t, u in ((0, 2), (3, 5)):
            if (i, t) not in self.motion:
                self.motion[i, t] = displacements(source[t], source[u], reg)
                self.regions[i, t] = joint_regions(self.joints[i, t], self.parts[i, t])
            if self.motion[i, t] is None:
                return None
            ref, ref_ok, _ = self.motion[i, t]
            observed, query_ok, body = query[t]
            warp, reverse = reg.fields(frames[t], source[t])
            y, x = np.indices(query_ok.shape, dtype=np.float32)
            grid = np.stack((x, y), axis=2)
            coords = grid + warp

            def warped(field, method=cv2.INTER_LINEAR):
                return cv2.remap(field, coords, None, method)

            photo = cv2.absdiff(warped(source[t]), frames[t]).mean(2)
            valid = (
                query_ok
                & (warped(ref_ok.astype(np.uint8), cv2.INTER_NEAREST) > 0)
                & (np.linalg.norm(warp + warped(reverse), axis=2) < 0.9)
                & (photo < 18)
                & (tip_features(frames[t], preserve_edges=True)[:, :, 0] > 0.4)
            )
            joints = warped(self.regions[i, t], cv2.INTER_NEAREST)
            ref_motion = warped(ref)
            residual = np.linalg.norm(ref_motion - observed, axis=2)
            knuckles = valid & (joints > 0)
            active = knuckles & (joints == role) & (np.linalg.norm(ref_motion, axis=2) > 0.65)
            if knuckles.sum() < 15 or active.sum() < 5:
                return None
            dot = (observed * ref_motion).sum(2)
            follows = (
                active
                & (dot > 0.5 * np.linalg.norm(ref_motion, axis=2) * np.linalg.norm(observed, axis=2))
                & (np.linalg.norm(observed, axis=2) > 0.5)
            )
            # Include the inactive fingers: the wrong finger template can otherwise explain the wrist.
            cost.append(
                float(
                    np.median(residual[active])
                    + np.mean(np.minimum(3, residual[knuckles]))
                    + np.median(photo[knuckles]) / 22
                )
            )
            excursions.append(
                dict(
                    samples=int(active.sum()),
                    following=int(follows.sum()),
                    motion=float(np.median(np.linalg.norm(observed[active], axis=1))),
                )
            )
            if follows.any():
                yx = np.column_stack(np.nonzero(follows))
                y0, x0 = yx[len(yx) // 2]
                xy = np.float32([x0, y0])
                nearest = self.joints[i, t, role - 1, :3, :2]
                mapped = coords[y0, x0]
                ordinal = int(np.linalg.norm(nearest - mapped, axis=1).argmin())
                origin_points.append(
                    dict(
                        joint=["MCP", "PIP", "DIP"][ordinal],
                        start=xy.tolist(),
                        end=(xy + observed[y0, x0] + body).round(3).tolist(),
                    )
                )
            else:
                origin_points.append(None)
            if tracks is None:
                continue  # Discover a finger from its joints before a pad track exists.
            mapped = tracks[t] + sample_surface(warp, tracks[t])
            labels = sample_surface(self.parts[i, t], mapped, cv2.INTER_NEAREST)
            ok = np.linalg.norm(mapped + sample_surface(reverse, mapped) - tracks[t], axis=1) < 0.85
            hist = np.bincount(labels[ok], minlength=5)[1:]
            winner = int(hist.argmax()) + 1
            tissue.append(winner if hist.max() >= max(5, 0.68 * len(labels)) else 0)
        return dict(
            role=role, cost=float(np.mean(cost)), tissue=tissue, knuckles=excursions, points=origin_points
        )

    def review(self, w, directory, reg):
        vote = w["strokeEvidence"]["withLeadAndCurl"]
        if vote["candidate"] is None or not vote["alternatives"]:
            return
        chain = vote["alternatives"][0]
        onset = w.get("turnOnset", {}).get("frames")
        if (
            not onset
            or not chain.get("intervals")
            or chain.get("sampleSize") != list(SIZE)
            or chain["intervals"][0]["frames"] != onset
            or onset[1] != onset[0] + 1
        ):
            return
        rows = {r["frame"]: r for r in w["preFrames"] + w["frames"]}
        seq = contact_frames(w)
        if not seq or any(f not in rows for f in seq) or any(
            not 0 < rows[b]["ptsMs"] - rows[a]["ptsMs"] <= w["maxGapMs"] for a, b in zip(seq, seq[1:])
        ):
            return
        if w["group"] in self.groups:
            raise ValueError("Knuckle calibration group in evaluation")
        paths = [directory / f"{f:03d}.png" for f in seq]
        if any(hashlib.sha256(load_rgb(path)).hexdigest() in self.hashes for path in paths):
            raise ValueError("Knuckle calibration exposure in evaluation")
        frames = [image(path)[0] for path in paths]
        tracks = track_pad(frames, chain, reg)
        if tracks is None:
            return
        query = {t: displacements(frames[t], frames[u], reg) for t, u in ((0, 2), (3, 5))}
        if any(v is None for v in query.values()):
            return
        # Two-way checks above cover each adjacent backward step. Also verify the
        # longer displacements used to decide whether this pad stayed with the body.
        reliable = np.ones(len(tracks[0]), bool)
        for t in (0, 3):
            reliable &= sample_surface(query[t][1].astype(np.uint8), tracks[t], cv2.INTER_NEAREST) > 0
        if reliable.sum() < max(5, 0.6 * len(reliable)):
            return
        tracks = [xy[reliable] for xy in tracks]
        witnesses = self.collect_views(frames, query, tracks, reg)
        xy = tracks[0]
        travel = np.linalg.norm(sample_surface(query[0][0], xy), axis=1)
        audit = w["knuckleTrackAudit"] = dict(
            frames=seq,
            tracked=len(xy),
            preTravel=float(np.median(travel)),
            views=witnesses,
            turnTravel=float(np.median(np.linalg.norm(sample_surface(query[3][0], tracks[3]), axis=1))),
        )
        self.resolve(vote, chain, audit)

    def collect_views(self, frames, query, tracks, reg, *, with_reference=False, limit=6):
        dist = ((self.descriptors - pad_view_descriptor(frames[0])) ** 2).mean(1)
        cameras = sorted(set(self.cameras), key=lambda c: dist[self.cameras == c].min())
        witnesses = []
        for camera in cameras[:limit]:
            ids = np.flatnonzero(self.cameras == camera)
            if dist[ids].min() > 0.04:
                continue
            trials = [self.measure(i, frames, query, tracks, reg) for i in ids]
            # Repeated takes at one placement provide alternatives for a role, never extra camera votes.
            best_by_role = {}
            for index, trial in zip(ids, trials, strict=True):
                if trial is None:
                    continue
                existing = best_by_role.get(trial["role"])
                if existing is None or trial["cost"] < existing["cost"]:
                    best_by_role[trial["role"]] = (
                        dict(trial, reference=int(index)) if with_reference else trial
                    )
            found = sorted(best_by_role.values(), key=lambda v: v["cost"])
            if len(found) < 2:
                continue
            best = found[0]
            witnesses.append(
                dict(
                    best,
                    camera=str(camera),
                    second=found[1]["cost"],
                    roles=len(found),
                    roleCosts={str(v["role"]): v["cost"] for v in found},
                )
            )
        return witnesses

    @staticmethod
    def resolve(vote, chain, audit):
        prior = DIGITS.index(vote["candidate"]) + 1
        # A quiet pad is common while holding a grip. Veto only when two cameras identify
        # that same support tissue and an opposite-hand knuckle approaches it in the query.
        # At least one witness must continue with that hand through the start of the turn.
        if audit["preTravel"] < 0.28 and audit["turnTravel"] < 0.85:
            leads = [
                v
                for v in audit["views"]
                if v["cost"] < 2.2
                and v["second"] > v["cost"] * 1.2
                and v["tissue"][0] == prior
                and v["tissue"][1] in (0, prior)
                and v["knuckles"][0]["following"] >= max(5, 0.7 * v["knuckles"][0]["samples"])
            ]
            hands = {DIGITS[v["role"] - 1][0] for v in leads}
            if (
                len(leads) >= 2
                and len(hands) == 1
                and vote["candidate"][0] not in hands
                and any(
                    v["tissue"][1] == prior
                    and v["knuckles"][1]["following"] >= max(5, 0.7 * v["knuckles"][1]["samples"])
                    for v in leads
                )
            ):
                audit.update(decision="stationary-opposite-support", witnesses=[v["camera"] for v in leads])
                vote.update(candidate=None, evidence="ambiguous")
                return
        views = [
            v
            for v in audit["views"]
            if v["cost"] < 1.6
            and v["second"] > v["cost"] * 1.25
            and all(k["following"] >= max(5, 0.6 * k["samples"]) for k in v["knuckles"])
        ]
        if len(views) < 2 or len({v["role"] for v in views}) != 1:
            return
        role = views[0]["role"]
        if prior == role:
            return
        digit = DIGITS[role - 1]
        if (
            digit[0] == vote["candidate"][0]
            and all(str(prior) in v["roleCosts"] and v["tissue"] == [role, role] for v in views)
            and audit["preTravel"] > 0.65
        ):
            corrected = dict(chain, finger=digit, evidence="pre-turn-knuckle-identity")
            vote.update(
                candidate=digit,
                evidence=corrected["evidence"],
                alternatives=[corrected, *vote["alternatives"]],
            )
            audit.update(decision="reidentified", witnesses=[v["camera"] for v in views])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ("windows", "labels", "paired"):
        parser.add_argument("--" + key, type=Path, nargs="+", required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    calibrate(args.windows, args.labels, args.paired, args.output)
