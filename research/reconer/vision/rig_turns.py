"""Upper-layer motion in the Blender rig (+Z points out of the U face)."""

import math


def u_pivot_angle(move, degrees):
    """Convert unsigned cumulative relay progress to a Blender Z angle in radians."""
    signs = {"U": -1, "U2": -1, "U'": 1, "U2'": 1, "U'2": 1}
    if move not in signs:
        raise ValueError(f"Unsupported upper-layer move: {move!r}")
    if not math.isfinite(degrees) or degrees < 0:
        raise ValueError(f"Expected finite nonnegative rig progress, got {degrees!r}")
    return signs[move] * math.radians(degrees)


def top_corners(stickers):
    names = {name: key for key, (name, upper) in stickers.items() if upper}
    return [names[f"Sticker U ({xyz})"] for xyz in ("-1,-1,1", "1,-1,1", "-1,1,1")]


def check_projected_turn(move, samples, corners, tolerance_deg=0.25):
    """Audit a fixed orthographic camera using physical sticker IDs, before masking."""
    import numpy as np

    if len(samples) < 2:
        raise ValueError("Need two or more samples to check rotation")
    prior = None
    total = 0.
    for row in samples:
        origin, x, y = np.array([row["upper"][key] for key in corners], dtype=float)
        basis = np.column_stack((x-origin, y-origin))
        if "degree" not in row:
            raise ValueError(f"Missing rig progress at frame {row['frame']}")
        expected = u_pivot_angle(move, row["degree"])
        if not np.isfinite(basis).all() or np.linalg.cond(basis) > 50:
            raise ValueError(f"Unobservable U face at frame {row['frame']}")
        if prior is not None:
            prev, angle, frame = prior
            if abs(expected) + math.radians(tolerance_deg) < abs(angle):
                raise ValueError(f"Reversed cumulative rig progress at frame {row['frame']}")
            step = math.degrees(expected-angle)
            if row["frame"] <= frame or abs(step) >= 180-tolerance_deg:
                raise ValueError("Frame order or angular sampling is ambiguous")
            # The constant camera projection cancels, including camera roll and mirroring.
            delta = np.linalg.solve(prev, basis)
            observed = math.degrees(math.atan2(delta[1, 0]-delta[0, 1], delta.trace()))
            if not np.allclose(delta.T @ delta, np.eye(2), atol=.012) or np.linalg.det(delta) <= 0:
                raise ValueError(f"Nonrigid projected U turn at frame {row['frame']}")
            if abs(step-observed) > tolerance_deg:
                raise ValueError(f"Frame {row['frame']}: expected {step:.2f}°, observed {observed:.2f}°")
            total += abs(step)
        prior = basis, expected, row["frame"]
    if total < 2:
        raise ValueError("Insufficient rotation to verify the U direction")
    return round(total, 3)


def verify_windows(windows, paired, stickers):
    from synthetic_fingers import paired_view, read

    if not windows:
        raise ValueError("Expected at least one U-turn window")
    corners = top_corners(stickers)
    views = {}
    travel = {}
    for w in windows:
        if w["id"] in travel:
            raise ValueError(f"Duplicate window: {w['id']}")
        view = paired_view(w, source=True)
        if view not in views:
            views[view] = {row["frame"]: row for row in read(paired/view/"labels.json")}
        frames = [views[view][r["frame"]] for r in w["frames"]]
        try:
            travel[w["id"]] = check_projected_turn(w["move"], frames, corners)
        except ValueError as error:
            raise ValueError(f"{w['id']}: {error}") from error
    return travel

if __name__ == "__main__":
    import argparse
    import json
    from pathlib import Path
    from synthetic_fingers import read

    parser = argparse.ArgumentParser(description="Validate projected U-turns before using fixed-camera Blender clips")
    for key in ("paired", "windows", "stickers"):
        parser.add_argument("--" + key, type=Path, required=True)
    args = parser.parse_args()
    print(json.dumps(verify_windows(read(args.windows), args.paired, read(args.stickers)), indent=2))
