"""Detect repeated pictures in broadcasts by comparing a common camera area.

Only use this as a second, independent reading. Keep every input timestamp in
the final replay, including repeated exposures. Never use solve time as fps.
"""
from io import StringIO
import cv2 as cv
import numpy as np


def observed_changes(pixels, boxes):
    unit = np.arange(48, dtype=np.float32)/48 - .5
    xx, yy = np.meshgrid(unit, unit)
    shifts = np.asarray(boxes, dtype=np.float32)
    centers = shifts[:, :2]+shifts[:, 2:]*.5
    values = []
    for i in range(1, len(pixels)):
        span = .68*min(shifts[i-1, 2], shifts[i, 2])
        if np.max(abs(centers[i]-centers[i-1])) > .4*span:
            values.append(255.)
            continue
        origin = (centers[i]+centers[i-1])*.5
        def view(j):
            x, y, s = shifts[j]
            return cv.remap(pixels[j], ((origin[0]-x)+xx*span)*320/s-.5,
                            ((origin[1]-y)+yy*span)*320/s-.5, cv.INTER_LINEAR)
        d = cv.absdiff(view(i-1), view(i))
        values.append(float(np.mean(d)))
    return np.asarray(values)


def select(values, fps, pin):
    if fps < 45:
        return
    # Detect repeating exposures *during motion*, not from time spent at rest.
    strong = values > 9
    inds = np.flatnonzero(strong)
    if len(inds) < max(len(values)*.14, fps*2):
        return
    gaps = np.diff(inds)
    if np.mean((gaps > 1) & (gaps <= 5)) < .50:
        return
    ref = np.median(values[strong])
    duplicate = values < min(4., .10*ref)
    if np.mean(duplicate) < .30:
        return
    # Keep sparse readings of long still periods for seed generation.
    kept = [0]
    for t, same in enumerate(duplicate, 1):
        if not same or t-kept[-1] >= round(.12*fps) or t in (pin, len(values)):
            kept.append(t)
    rate = fps * len(kept) / (len(values)+1)
    if not 20 <= rate <= .78 * fps:
        return
    return np.asarray(kept)


def candidate(change, fps):
    # Crop motion exaggerates changes on duplicated pictures. Only reject
    # obvious non-broadcasts here. Camera-aligned exposures decide below.
    return fps >= 45 and len(change) >= 2*fps and np.mean(np.asarray(change)<4.) >= .08


def exposures(pixels, record):
    boxes = record["boxes"]
    fps = record["source"]["fps"]
    pin = record["hold"]["lastStill"]
    changes = observed_changes(pixels, boxes)
    kept = select(changes, fps, pin)
    if kept is None:
        return
    # A feed can freeze during the solve. A periodic sample kept to test
    # the opening is redundant once we confirm the last exposure still
    # matches this one. Keep the estimated cadence independent of pauses.
    accepted = [0]
    noise = min(4., .10*float(np.median(changes[changes > 9])))
    for t in map(int, kept[1:]):
        if pin < t < len(pixels)-1 and changes[t-1] < noise:
            prev = accepted[-1]
            delta = observed_changes([pixels[prev], pixels[t]], [boxes[prev], boxes[t]])[0]
            if delta <= noise*1.5:
                continue
        accepted.append(t)
    if len(accepted)*fps >= 20*len(pixels):
        return dict(kept=accepted, nominal=len(kept), change=np.round(changes, 3).tolist(),
                    sourceFrames=len(boxes), fps=fps, effectiveFps=fps*len(accepted)/len(boxes))


def plan(job, cache, record, series):
    from pickup.release import return_to_table
    kept = np.asarray(series["kept"])
    last = len(kept)-1
    assert kept[0] == 0 and kept[-1] == len(record["boxes"])-1
    fps = series["fps"]*series["nominal"]/series["sourceFrames"]
    anchor = int(np.searchsorted(kept, record["hold"]["lastStill"]))
    # Allow a short post-roll after release. This is only a preference
    # among observed solved grids. Never force a state or truncate the clip.
    drop = return_to_table(record)
    release = drop["frame"] if drop else kept[-1]-round(.75*series["fps"])
    at = int(np.searchsorted(kept, release))
    width, flow, gain = 64, .25, 2.2
    commands = []
    for direction in ("forward", "reverse"):
        rev = direction == "reverse"
        span = max(last-at+round(.16*fps) if rev else anchor, round(3.5*fps))
        args = [job, cache, job/"alternate"/direction, direction, span, 0 if rev else last,
                width, fps, "-" if rev else anchor, flow, gain, 0, last, 0, 0, "pickup", at]
        commands.append(list(map(str, args)))
    return dict(name="alternate", calibrated=True, prior=None, stabilize=False, width=width,
                flow=flow, gate=gain, commands=commands)


def compact_seeds(seeds, boxes, indices):
    kept = np.asarray(indices)
    rows = iter(seeds.splitlines())
    dest = {}
    for header in rows:
        k, count = map(int, header.split())
        j = int(np.searchsorted(kept, k, side='right'))-1
        if kept[j] == k or j not in dest:
            dest[j] = (k, [next(rows) for _ in range(count)])
        else:
            for _ in range(count):
                next(rows)
    assert len(kept)-1 in dest
    out = StringIO()
    for j, (k, poses) in dest.items():
        out.write(f'{j} {len(poses)}\n')
        for pose in poses:
            row = remap(['']*7 + pose.split(), boxes[k], boxes[kept[j]])
            out.write(' '.join(row[7:])+'\n')
    return out.getvalue()


def remap(row, source, target):
    q = row.copy()
    x, y, size = source
    a, b, side = target
    q[7] = str(((x-a)*320+float(q[7])*size)/side)
    q[8] = str(((y-b)*320+float(q[8])*size)/side)
    q[9] = str(float(q[9])*size/side)
    return q


def expand(path, boxes, kept, reverse):
    # On the reverse walk a move belongs to the *last* frame of the
    # preceding state, not to an arbitrary position inside a repeated image.
    rows = [line.split() for line in path.splitlines()]
    with StringIO() as f:
        for j, row in enumerate(rows):
            idx = int(row[0])
            start = int(kept[idx])
            end = int(kept[idx+1]) if idx+1 < len(kept) else len(boxes)
            if reverse and j == 0:
                end = start+1
            for t in (reversed(range(start, end)) if reverse else range(start, end)):
                q = remap(row, boxes[start], boxes[t])
                q[0] = str(t)
                if t != (end-1 if reverse else start):
                    q[1] = '-'
                f.write(' '.join(q)+'\n')
        return f.getvalue()
