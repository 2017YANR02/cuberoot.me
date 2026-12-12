"""Resolve neighboring fingers from separate, visible PIP/DIP tracks before the pad is occluded."""

import cv2
import numpy as np

from finger_surfaces import pad_view_descriptor
from knuckle_tracks import displacements
from synthetic_fingers import DIGITS
from tip_references import tip_features


def grid(image):
    y, x = np.indices(image.shape[:2], dtype=np.float32)
    return np.stack((x, y), axis=2)


def remap(field, xy):
    return cv2.remap(field, xy, None, cv2.INTER_LINEAR)


def approach_tracks(frames, reg):
    """Track query pixels independently of any anatomical labels."""
    first = frames[0]
    initial = grid(first)
    path = [initial]
    good = np.ones(first.shape[:2], bool)
    for before, after in zip(frames[:3], frames[1:4]):
        forward, backward = reg.fields(before, after)
        xy = path[-1]
        nxt = xy + remap(forward, xy)
        good &= np.linalg.norm(nxt + remap(backward, nxt) - xy, axis=2) < 0.75
        good &= cv2.absdiff(remap(after, nxt), remap(before, xy)).mean(2) < 16
        good &= remap(tip_features(after, preserve_edges=True)[:, :, 0], nxt) > 0.4
        path.append(nxt)
    span = displacements(first, frames[3], reg)
    if span is None:
        return None
    relative, reliable, body = span
    good &= reliable & (np.linalg.norm(path[-1] - initial - relative - body, axis=2) < 0.75)
    return path, good, body


def measure_pair(bank, i, first, skin, path, reliable, reg):
    role = int(bank.drivers[i])
    other = next(k for k, d in enumerate(DIGITS, 1) if k != role and d[0] == DIGITS[role - 1][0])
    ref, parts = bank.images[i, 0], bank.parts[i, 0]
    xy = path[0]
    warp, reverse = reg.fields(ref, first)
    mapped = xy + warp
    valid = (cv2.absdiff(remap(first, mapped), ref).mean(2) < 20) & (
        np.linalg.norm(warp + remap(reverse, mapped), axis=2) < 0.85
    )
    hand = (parts == role) | (parts == other)
    # Align the scene outside these fingers. Local flow alone can map one finger onto the other.
    extent = np.array(first.shape[1::-1])
    anchors = valid & ~hand & ((xy > 0.125 * extent) & (xy < 0.875 * extent)).all(2)
    if anchors.sum() < 30 or not hand.any():
        return None
    align, _ = cv2.estimateAffinePartial2D(
        xy[anchors], mapped[anchors], method=cv2.RANSAC, ransacReprojThreshold=1.7
    )
    if align is None:
        return None
    aligned = cv2.transform(xy, align.astype(np.float32))
    warp_cost = np.minimum(7, np.linalg.norm(mapped - aligned, axis=2))[hand].mean()
    region = cv2.dilate(hand.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
    shape_cost = np.abs(tip_features(ref, preserve_edges=True)[:, :, 0] - remap(skin, aligned))[region].mean()
    valid &= remap(reliable.astype(np.float32), mapped) > 0.9
    valid &= remap(skin, mapped) > 0.45
    trajectories = [remap(points, mapped) for points in path]
    joints = {}
    for code, joint, key in (
        (role, 1, "pip"),
        (role, 2, "dip"),
        (other, 1, "neighborPip"),
        (other, 2, "neighborDip"),
    ):
        center = bank.joints[i, 0, code - 1, joint, :2]
        tissue = valid & (parts == code) & (np.linalg.norm(xy - center, axis=2) < 4.2)
        if tissue.sum() >= 5:
            joints[key] = np.array([np.median(points[tissue], axis=0) for points in trajectories])
    neighbor_dip = joints.pop("neighborDip", None)
    return dict(
        reference=int(i),
        role=role,
        cost=float(warp_cost + 8 * shape_cost),
        joints=joints,
        neighborDip=neighbor_dip,
    )


def matches_pad(trial, body, pad_motion):
    tracks = trial["joints"]
    if len(tracks) != 3 or np.linalg.norm(pad_motion) < 0.6:
        return False
    pip, dip, neighbor = (tracks[key] for key in ("pip", "dip", "neighborPip"))
    if np.min(np.linalg.norm(pip - neighbor, axis=1)) < 3:
        return False
    direction = pad_motion / np.linalg.norm(pad_motion)

    def travel(points):
        return np.dot(points[-1] - points[0] - body, direction)

    return travel(dip) > 0.65 and travel(pip) - travel(neighbor) > 0.22 and travel(dip) > travel(pip)


def distal_matches_pad(trial, body, approach, pitch):
    """Compare the observed distal joint with the pad and competing finger, in analysis pixels."""
    dip, neighbor = (trial["joints"][key] for key in ("dip", "neighborPip"))
    early, seated = [np.median(approach[key], axis=0) for key in ("start", "end")]
    motion = seated - early - body
    length = np.linalg.norm(motion)
    if length < 0.9 or np.min(np.linalg.norm(neighbor - dip, axis=1)) < 3:
        return False
    if max(np.linalg.norm(early - dip[0]), np.linalg.norm(seated - dip[-1])) > pitch:
        return False
    direction = motion / length
    distal = dip[-1] - dip[0] - body
    other = neighbor[-1] - neighbor[0] - body
    return (
        distal @ direction > 0.85 * np.linalg.norm(distal)
        and (distal - other) @ direction > 0.5
        and np.linalg.norm(distal - motion) < 0.5 * length
    )


def paired_pad_order(trial, active, support, pitch):
    """Verify that the two measured pad locations continue their own distal segments."""
    finger = trial["joints"]
    neighbor_dip = trial["neighborDip"]
    if neighbor_dip is None:
        return False
    dip, other = finger["dip"][-1], neighbor_dip[-1]
    direct = np.linalg.norm(active - dip) + np.linalg.norm(support - other)
    crossed = np.linalg.norm(support - dip) + np.linalg.norm(active - other)
    if crossed - direct < 0.2 * pitch:
        return False
    for base, joint, pad in ((finger["pip"][-1], dip, active), (finger["neighborPip"][-1], other, support)):
        segment, extension = joint - base, pad - joint
        if np.linalg.norm(extension) > pitch or extension @ segment <= 0.55 * np.linalg.norm(
            extension
        ) * np.linalg.norm(segment):
            return False
    return True


def compare_neighbors(bank, frames, reg):
    approach = approach_tracks(frames, reg)
    if approach is None:
        return []
    path, reliable, body = approach
    distances = ((bank.descriptors - pad_view_descriptor(frames[0])) ** 2).mean(1)
    cameras = sorted(set(bank.cameras), key=lambda c: distances[bank.cameras == c].min())
    skin = tip_features(frames[0], preserve_edges=True)[:, :, 0]
    candidates = []
    for camera in cameras[:18]:
        indices = np.flatnonzero(bank.cameras == camera)
        if distances[indices].min() > 0.04:
            continue
        trials = [measure_pair(bank, i, frames[0], skin, path, reliable, reg) for i in indices]
        for side in ("L", "R"):
            paired = sorted(
                (v for v in trials if v and DIGITS[v["role"] - 1][0] == side), key=lambda v: v["cost"]
            )
            if not paired:
                continue
            best = paired[0]
            rival = next((v for v in paired if v["role"] != best["role"]), None)
            if rival is None or rival["cost"] < 1.12 * best["cost"] or best["cost"] > 4.2:
                continue
            if {"dip", "neighborPip"} <= best["joints"].keys():
                candidates.append(dict(best, camera=str(camera), rivalCost=rival["cost"], body=body))
    return candidates
