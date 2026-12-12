"""Build context windows from the paired Blender dataset's *cube* geometry."""
import argparse
import json
import math
from pathlib import Path

import cv2
import numpy as np

from synthetic_fingers import paired_view, read


def cube_geometry(sample, mask, stickers):
    upper, body, contours = {}, {}, {}
    for sticker, (_, on_upper_layer) in stickers.items():
        visible = mask == int(sticker)
        y, x = np.nonzero(visible)
        if on_upper_layer:
            cx, cy = sample["upper"][sticker]
            if not (0 <= cy < mask.shape[0] and 0 <= cx < mask.shape[1] and visible[int(cy), int(cx)]):
                continue
            upper[sticker] = [cx, cy]
            edges, _ = cv2.findContours(visible.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            contours[sticker] = [edge.reshape(-1, 2).tolist() for edge in edges if len(edge) >= 3]
        elif len(x) >= 6:
            body[sticker] = [float(np.median(x)), float(np.median(y))]
    y, x = np.nonzero((mask > 0) & (mask <= 60))
    if not len(x) or max(np.ptp(x), np.ptp(y)) <= 0:
        raise ValueError(f"Cannot measure cube scale on frame {sample['frame']}")
    return dict(upper=upper, body=body, pitch=float(max(np.ptp(x), np.ptp(y))/3), upperContours=contours)


def prepare(windows, paired, stickers, fps):
    if not math.isfinite(fps) or fps <= 0:
        raise ValueError("Expected a positive known synthetic frame rate")
    first_strokes = {}
    views = {}
    for w in windows:
        view = paired_view(w)
        if w["boundary"] != "synthetic" or not w["frames"]:
            raise ValueError("Expected a nonempty synthetic stroke")
        views.setdefault(view, []).append(w)
        if w["stroke"] == 1 and "sequenceId" in w:
            key = (view, w["group"], w["sequenceId"])
            if key in first_strokes:
                raise ValueError(f"Ambiguous first stroke: {key}")
            first_strokes[key] = w["frames"][0]["frame"]
    for view, clips in views.items():
        source = paired / view
        samples = read(source / "labels.json")
        with np.load(source / "frontmost.npz", allow_pickle=False) as data:
            masks = data["mask"]
        by_frame = {s["frame"]: (s, m) for s, m in zip(samples, masks, strict=True)}
        for w in clips:
            first = w["frames"][0]
            onset = first["frame"]
            action = first_strokes.get((view, w["group"], w.get("sequenceId")), onset)
            if action > onset:
                raise ValueError("Sequence starts after the stroke")
            start = max(action-1, w.get("contextStartFrame", action-1))
            lead = []
            # Traverse backwards, stopping at the first missing source image.
            for f in range(onset-1, start-1, -1):
                if f not in by_frame or not (source / f"{f:03}.png").is_file():
                    break
                lead.append(dict(frame=f, ptsMs=first["ptsMs"]-(onset-f)*1000/fps,
                                 **cube_geometry(*by_frame[f], stickers)))
            w["preFrames"] = lead[::-1]
            for row in w["frames"]:
                geometry = cube_geometry(*by_frame[row["frame"]], stickers)
                row["upperContours"] = geometry["upperContours"]
                for key in ("body", "upper", "pitch"):
                    row.setdefault(key, geometry[key])
                row["fingers"] = {}
    return windows


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("windows", "paired", "stickers", "output"):
        parser.add_argument("--"+name, type=Path, required=True)
    parser.add_argument("--fps", type=float, required=True)
    args = parser.parse_args()
    result = prepare(read(args.windows), args.paired, read(args.stickers), args.fps)
    with args.output.open("x") as out:
        json.dump(result, out, separators=(",", ":"))
