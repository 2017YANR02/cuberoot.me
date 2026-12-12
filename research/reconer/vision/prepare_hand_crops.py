"""Prepare fixed, native-pixel hand crops for offline RGB coarse-window inference."""
import argparse
import hashlib
import json
from pathlib import Path
from tempfile import TemporaryDirectory

import cv2
import numpy as np
from PIL import Image

from synthetic_fingers import paired_view, read


def cube_extent(rgb):
    """Locate a compact group of distinct saturated colors in a coarse hand view."""
    # Only localization uses a thumbnail. Crop coordinates refer to the source pixels.
    height, width = rgb.shape[:2]
    scale = min(1., 480/max(width, height))
    if scale < 1:
        rgb = cv2.resize(rgb, (max(1, round(width*scale)), max(1, round(height*scale))),
                         interpolation=cv2.INTER_AREA)
    hue, sat, value = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).transpose(2, 0, 1)
    colors = [(hue < 10) | (hue >= 165), (hue >= 10) & (hue < 34),
              (hue >= 34) & (hue < 90), (hue >= 90) & (hue < 145)]
    masks = [color & (sat > minimum) & (value > 48)
             for color, minimum in zip(colors, (150, 155, 95, 82))]
    side = round(min(hue.shape)*.16) | 1
    density = np.sort([cv2.boxFilter(m.astype(np.float32), -1, (side, side)) for m in masks], axis=0)
    score = density[-2] + 2*density[-3]
    if score.max() < .075:
        return None
    y, x = np.unravel_index(score.argmax(), score.shape)
    yy, xx = np.ogrid[:hue.shape[0], :hue.shape[1]]
    local = (np.abs(xx-x) < side) & (np.abs(yy-y) < side)
    pixels = np.column_stack(np.nonzero(local & np.any(masks, axis=0)))
    if len(pixels) < 8:
        return None
    low, high = np.percentile(pixels, [4, 96], axis=0)
    center = (low+high)[::-1]/2
    return np.r_[center, max(high-low)]/scale


def fixed_box(size, observations):
    width, height = size
    whole = (0, 0, width, height)
    valid = [v for v in observations if v is not None]
    if not valid or (width <= 240 and height <= 160):
        return whole
    values = np.array(valid)
    center = np.median(values[:, :2], axis=0)
    consistent = np.abs(values[:, :2]-center).max(axis=1) < np.median(values[:, 2])
    if consistent.sum() < .6*len(observations):
        return whole
    cluster = values[consistent]
    # Use one rectangle across the stroke. Keep space on both sides for the hands.
    span = np.percentile(cluster[:, 2], 75)
    units = min(int(np.ceil(span)), width//3, height//2)
    w, h = 3*units, 2*units
    if units < 1 or w >= .86*width:
        return whole
    x, y = np.rint(center-[w/2, h/2]).astype(int)
    x, y = int(np.clip(x, 0, width-w)), int(np.clip(y, 0, height-h))
    # If a minority of observations disagrees it may be a logo. A crop that
    # clips the supported cube positions cannot establish reliable motion.
    if np.any(np.abs(cluster[:, :2]-[x+w/2, y+h/2])+cluster[:, 2:3]/2 > [w/2, h/2]):
        return whole
    return x, y, w, h


def prepare(windows, paired, output):
    if not windows or len({w['id'] for w in windows}) != len(windows):
        raise ValueError("Expected distinct windows")
    if output.exists():
        raise FileExistsError(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output.parent) as staging:
        dataset = Path(staging)/"dataset"
        dataset.mkdir()
        prepared = []
        for number, w in enumerate(windows, 1):
            if w.get("boundary") != "coarse" or not w.get("frames") or "handCrop" in w:
                raise ValueError("Expected original coarse RGB windows")
            view = paired_view(w)
            rows = [*w["preFrames"], *w["frames"]]
            if (any(type(r["frame"]) is not int or r["frame"] < 0 or not np.isfinite(r["ptsMs"]) for r in rows)
                    or any(b["frame"] <= a["frame"] or b["ptsMs"] <= a["ptsMs"] for a, b in zip(rows, rows[1:]))):
                raise ValueError(f"Expected ordered source frames and timestamps in {w['id']}")
            observations, fingerprints = [], []
            size = None
            for r in rows:
                with Image.open(paired/view/f"{r['frame']:03}.png") as im:
                    if size is not None and im.size != size:
                        raise ValueError(f"Source size changes inside {w['id']}")
                    size = im.size
                    rgb = np.asarray(im.convert("RGB"))
                    fingerprints.append(hashlib.sha256(rgb).hexdigest())
                    observations.append(cube_extent(rgb) if size[0] > 240 or size[1] > 160 else None)
            x, y, width, height = fixed_box(size, observations)
            directory = dataset/str(number)
            directory.mkdir()
            out = {k: w[k] for k in ("id", "group", "stroke", "boundary", "maxGapMs", "move", "sequenceId") if k in w}
            out.update(rgbView=str(number), handCrop=dict(sourceView=view, sourceSize=size,
                       xywh=[x, y, width, height]), preFrames=[], frames=[])
            for i, (r, fingerprint) in enumerate(zip(rows, fingerprints, strict=True)):
                name = f"{r['frame']:03}.png"
                with Image.open(paired/view/name) as im:
                    rgb = im.convert("RGB")
                    if im.size != size or hashlib.sha256(np.asarray(rgb)).hexdigest() != fingerprint:
                        raise ValueError(f"Source changed during preparation: {view}/{name}")
                    rgb.crop((x, y, x+width, y+height)).save(directory/name)
                section = "preFrames" if i < len(w["preFrames"]) else "frames"
                out[section].append(dict(frame=r["frame"], ptsMs=r["ptsMs"], sourceRgbHash=fingerprint))
            prepared.append(out)
        (dataset/"windows.json").write_text(json.dumps(prepared, ensure_ascii=False))
        dataset.rename(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("windows", "paired", "output"):
        parser.add_argument("--"+name, type=Path, required=True)
    args = parser.parse_args()
    prepare(read(args.windows), args.paired, args.output)
