"""Confirm a local sticker exchange around the observed hands in native frames."""

import cv2
import numpy as np

from opening_precontact import DIGITS, chain
from opening_sticker_exchange import closest, sticker_regions


def contacting_digit(endpoint, pitch, poses, paths, size):
    """Require the distal joint to extend toward the departing end in both views."""
    winners = set()
    for path in paths:
        for view in ("original", "reflected"):
            tips = {}
            for digit in DIGITS:
                joint, tip = chain(poses.get(path.stem, {}).get(view, {}), digit, size)[-2:]
                if np.isfinite(tip).all():
                    tips[digit] = (np.linalg.norm(endpoint - tip), joint, tip)
            if len(tips) < 3:
                return None
            ranked = sorted(tips, key=lambda digit: tips[digit][0])
            distance, joint, tip = tips[ranked[0]]
            if (
                distance > 0.7 * pitch
                or tips[ranked[1]][0] - distance < 0.4 * pitch
                or not np.isfinite(joint).all()
                or (tip - joint) @ (endpoint - tip) <= 0
            ):
                return None
            winners.add(ranked[0])
    return winners.pop() if len(winners) == 1 else None


def contact_materials(image):
    hue, saturation, value = cv2.split(cv2.cvtColor(image, cv2.COLOR_BGR2HSV))
    colors = np.zeros_like(hue)
    for number, band in enumerate(
        (
            (hue < 13) | (hue > 168),
            (hue >= 13) & (hue < 39),
            (hue >= 39) & (hue < 91),
            (hue >= 91) & (hue < 146),
        ),
        1,
    ):
        colors[band & (saturation > 65) & (value > 48)] = number
    colors[(saturation < 48) & (value > 135)] = 6
    return colors


def held_neighbors(tables, origin, end, pitch):
    """Estimate translation from stable material on the other side of the layer seam."""
    axis = end - origin
    axis = axis / np.linalg.norm(axis)
    normal = np.array([-axis[1], axis[0]])
    for side in (-1, 1):
        offsets = []
        for patch in tables[1]:
            gap = patch.center - origin
            if (
                patch.color == 6
                or not 0.075 * pitch**2 < patch.area < 3 * pitch**2
                or not 0.7 * pitch < side * (gap @ normal) < 3.8 * pitch
                or abs(gap @ axis) > 4 * pitch
            ):
                continue
            found = [closest(patch, table, 0.85 * pitch) for table in tables]
            if all(q is not None for q in found):
                offsets.append((patch, np.array([q.center - patch.center for q in found])))
        for i, (patch, track) in enumerate(offsets):
            for other, second in offsets[:i]:
                if (
                    np.linalg.norm(other.center - patch.center) > 0.7 * pitch
                    and np.linalg.norm(track - second, axis=1).max() < 0.31 * pitch
                ):
                    return (track + second) / 2
    return None


def sliding_band(fields, tables, poses, paths, size):
    """A near pad touches one end while two new colors enter the same moving row."""
    for start in tables[1]:
        if start.color == 6 or start.area < 65:
            continue
        for end in tables[-1]:
            if end.color in (6, start.color) or not 0.4 < end.area / start.area < 3:
                continue
            direction = end.center - start.center
            pitch = np.sqrt(start.area)
            if not 2.0 * pitch < np.linalg.norm(direction) < 4.5 * pitch:
                continue
            digit = contacting_digit(start.center + 0.06 * direction, 1.2 * pitch, poses, paths, size)
            if not digit:
                continue
            held = held_neighbors(tables, start.center, end.center, pitch)
            if held is None:
                continue
            direction -= held[-1]
            normal = np.array([-direction[1], direction[0]]) / np.linalg.norm(direction)
            along = np.linspace(0.36, 1.0, 19)
            grid = (
                start.center
                + along[:, None, None] * direction
                + np.linspace(-0.20, 0.20, 5)[None, :, None] * pitch * normal
            )
            samples = []
            for field, delta in zip(fields, held):
                xy = np.rint(grid + delta).astype(int)
                if (xy < 0).any() or (xy >= size).any():
                    break
                samples.append(field[xy[:, :, 1], xy[:, :, 0]])
            if len(samples) != 5:
                continue
            before, rest, first, next_frame, finish = samples
            if (
                min((before == 6).mean(), (rest == 6).mean()) > 0.85
                and (first[:8] == 6).mean() > 0.75
                and (first[-4:] == start.color).mean() > 0.28
                and (next_frame[-8:] == start.color).mean() > 0.65
                and (finish[:8] == start.color).mean() > 0.65
                and (finish[-4:] == end.color).mean() > 0.55
            ):
                return digit
    return None


def adjacent_face_held(tables, fields, a, b, dest, other):
    # Test a neighboring material patch under both observed motions. A cube roll
    # should carry this surface with the two corners as well.
    axis = b.center - a.center
    span = np.linalg.norm(axis)
    u, v = (other.center - dest.center) / span, axis / span
    rotation = np.array([[u @ v, u[0] * v[1] - u[1] * v[0]], [u[1] * v[0] - u[0] * v[1], u @ v]])
    offsets = np.linspace(-0.48, 0.48, 9)
    grid = np.array(np.meshgrid(offsets, offsets)).reshape(2, -1).T
    size = np.array(fields[0].shape[::-1])
    for patch in tables[1]:
        if patch.color in (a.color, b.color) or not 0.09 * span**2 < patch.area < 0.65 * span**2:
            continue
        distance = np.linalg.norm(patch.center - (a.center + b.center) / 2)
        if not 0.45 * span < distance < 0.96 * span:
            continue
        prior, first, last = [closest(patch, tables[k], 0.14 * span) for k in (0, 2, 4)]
        if any(q is None for q in (prior, first, last)):
            continue
        xy = patch.center + np.sqrt(patch.area) * grid
        rotated = np.rint((xy - a.center) @ rotation.T + dest.center).astype(int)
        held = np.rint(xy + last.center - patch.center).astype(int)
        sample = np.rint(xy).astype(int)
        if any((arr < 0).any() or (arr >= size).any() for arr in (sample, held, rotated)):
            continue
        mask = fields[1][sample[:, 1], sample[:, 0]] == patch.color
        if mask.sum() < len(grid) / 2:
            continue
        fixed = fields[-1][held[:, 1], held[:, 0]][mask] == patch.color
        mobile = fields[-1][rotated[:, 1], rotated[:, 0]][mask] == patch.color
        if fixed.mean() > 0.78 and fixed.mean() - mobile.mean() > 0.10:
            return True
    return False


def turning_face(tables, fields):
    """Two differently colored corners rotate about a shared center beside a held surface."""
    before, rest, first, _, finish = tables
    for a in rest:
        if a.color not in (3, 4) or a.area < 18:
            continue
        for b in rest:
            if b.color not in (3, 4) or b.color == a.color or not 0.12 < b.area / a.area < 1.1:
                continue
            axis = b.center - a.center
            span = np.linalg.norm(axis)
            if not 2.1 * np.sqrt(a.area) < span < 4.9 * np.sqrt(a.area):
                continue
            previous = [closest(q, before, 0.13 * span) for q in (a, b)]
            if (
                any(q is None for q in previous)
                or max(np.linalg.norm(q.center - r.center) for q, r in zip(previous, (a, b))) > 0.08 * span
            ):
                continue
            if closest(a, first, 0.2 * span) is not None:
                continue
            for dest in finish:
                if dest.color != a.color or not 0.35 < dest.area / a.area < 2.3:
                    continue
                for other in finish:
                    if other.color != b.color or not 0.45 < other.area / b.area < 2.3:
                        continue
                    final = other.center - dest.center
                    if not 0.70 < np.linalg.norm(final) / span < 1.25 or abs(
                        axis @ final
                    ) > 0.24 * span * np.linalg.norm(final):
                        continue
                    mid = (a.center + b.center) / 2
                    if np.linalg.norm((dest.center + other.center) / 2 - mid) > 0.26 * span:
                        continue
                    if not adjacent_face_held(tables, fields, a, b, dest, other):
                        continue
                    # At departure the original corner disappears against a bright face.
                    # On a whole-cube pickup, colors typically leave the joint region together.
                    x, y = np.rint(a.center).astype(int)
                    if fields[1][y, x] == a.color and fields[2][y, x] == 6:
                        return True
    return False


def review_distal_drive(paths, fields, poses, first):
    size = np.array(fields[0].shape[::-1])
    for i in range(max(1, first), len(paths) - 3):
        digits = [chain(poses.get(paths[i].stem, {}).get("original", {}), d, size)[-1] for d in DIGITS]
        tips = np.array([pt for pt in digits if np.isfinite(pt).all()])
        if len(tips) < 3:
            continue
        center = np.median(tips, axis=0)
        radius = np.max(np.linalg.norm(tips - center, axis=1))
        if radius < 6:
            continue
        window = fields[i - 1 : i + 4]
        tables = [sticker_regions(f, (center, 0.60 * radius)) for f in window]
        digit = sliding_band(window, tables, poses, paths[i - 1 : i + 1], size)
        if digit or turning_face(tables, window):
            return dict(
                onset=[int(f.stem) for f in paths[i : i + 2]],
                driver=digit,
                distalDrive="pad-and-sliding-band" if digit else "turning-corners-and-held-side",
            )
    return None
