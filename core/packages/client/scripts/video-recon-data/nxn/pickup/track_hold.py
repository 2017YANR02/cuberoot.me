"""Prepare a second reading from camera-space observations and a verified hold."""
from pathlib import Path
import json
import math
import numpy as np
import cv2 as cv
import track
import steady
from pickup.opening import detect


def correct(record, images, offset, initial):
    width, fps = record['medianWidth'], record['source']['fps']
    size = np.array([record['source']['width'], record['source']['height']])
    boxes = np.asarray(record['boxes'], dtype=int).copy()
    early = boxes[:len(images)//3]
    prior = np.median(early[:, :2]+early[:, 2:3]*.5, 0) - offset
    anchor = detect(images, initial, width, fps, prior)
    if anchor is None:
        return None
    # Start at the last still frame; use the motion of real corners until the
    # detector has regained the handheld cube. Do not follow weak colour peaks.
    origin = np.array([anchor['x'], anchor['y']])
    start = anchor['lastStill']
    measurements = np.asarray(record['measurement'])
    ids = np.asarray(record['samples'])-record['first']
    good = (measurements[:, 4] < 2) & (measurements[:, 3] >= .30) & (ids > start) & (ids < len(images))
    hits = np.flatnonzero(good)
    first = next((i for i, j in zip(hits, hits[1:])
                  if ids[j]-ids[i] <= fps*.1 and
                  np.linalg.norm(measurements[i, :2]-measurements[j, :2]) < .5*width*record['samplingScale'] and
                  np.linalg.norm(measurements[i, :2]/record['samplingScale']-offset-origin) < 2*width), None)
    if first is None or ids[first]-start > min(40, fps*.65):
        return None
    end = int(ids[first])
    target = measurements[first, :2]/record['samplingScale']-offset
    path = np.linspace(origin, target, end-start+1)
    gray = {i:cv.cvtColor(images[start+i], cv.COLOR_BGR2GRAY) for i in range(len(path))}
    support = steady.bridge(gray, path, 0, end-start, width)
    # Keep the amount of surrounding context stable when the hands arrive.
    pad = min(round(fps*.2), len(boxes)-end-1)
    side = min(int(size.min()), round(width*1.8))
    coords = boxes[:, :2]+boxes[:, 2:]*.5
    coords[:start] = origin+offset
    coords[start:end+1] = path+offset
    tail = min(end+pad+1, len(boxes))
    if pad:
        t = np.arange(1, pad+1)/pad
        coords[end+1:tail] += (1-t[:, None])*(target+offset-(boxes[end, :2]+boxes[end, 2]*.5))
        boxes[end+1:tail, 2] = np.rint(side+(boxes[end+1:tail, 2]-side)*t)
    boxes[:end+1, 2] = side
    boxes[:tail, :2] = np.rint(np.clip(coords[:tail]-boxes[:tail, 2:]*.5, 0, size-boxes[:tail, 2:]))
    info = dict(**anchor, origin=(origin+offset).tolist(), offset=offset.tolist(),
                gridSource=(np.asarray(anchor['grid'])+offset).tolist(),
                stillFrame=record['first']+start, reacquired=record['first']+end,
                flowVotes=int(support))
    return dict(record, boxes=boxes.tolist(), hold=info)


def region(record):
    """Decode only a fixed camera patch, preserving presentation timestamps."""
    info = record['source']
    width, height = info['width'], info['height']
    frames = min(len(record['boxes']), round(info['fps']*7))
    boxes = np.asarray(record['boxes'][:frames])
    c = np.median(boxes[:, :2]+boxes[:, 2:]*.5, axis=0)
    side = min(width, height, 2*int(3*record['medianWidth']))
    if side < 48:
        return None
    x, y = (np.clip((c-side/2).astype(int), 0, [width-side, height-side])//2)*2
    edge = min(side, 640)
    if frames * edge**2 * 3 <= 1024**3:
        return int(x), int(y), side, edge, frames


def from_video(movie, record, initial, scratch):
    patch = region(record)
    if patch is None:
        return None
    x, y, side, edge, frames = patch
    info = record['source']
    vf = f'trim=start_frame={record["first"]},crop={side}:{side}:{x}:{y}:exact=1'
    if edge < side:
        vf += f',scale={edge}:{edge}:flags=area'
    p = Path(scratch)/'hold.bgr'
    with p.open('xb') as dst:
        for image in track.decode(movie, info, vf, edge, edge, frames, region=(x, y, side, side)):
            dst.write(image.tobytes())
    try:
        src = np.memmap(p, np.uint8, 'r', shape=(frames, edge, edge, 3))
        if edge < side:
            class Full:
                def __len__(self):return frames
                def __getitem__(self, i):return cv.resize(src[i], (side, side))
            images = Full()
        else:
            images = src
        return correct(record, images, np.array([x, y]), initial)
    finally:
        p.unlink()


def anchor_seed(seeds, record):
    """The regular Rust reader tries all 24 orientations against the scramble."""
    hold = record['hold']
    i = hold['lastStill']
    x, y, span = record['boxes'][i]
    center = (np.array(hold['origin'])-[x, y])*320/span
    a = hold['angle']
    c, s = math.cos(a), math.sin(a)
    scale = hold['width']*320/span/3
    pose = [*center, scale, .006, c, s, 0, -s, c, 0, 0, 0, 1, hold['score']]
    rows = iter(seeds.splitlines())
    values = {}
    for head in rows:
        k, n = map(int, head.split())
        values[k] = [next(rows) for _ in range(n)]
    values[i] = [' '.join(map(str, pose))]
    return ''.join(f'{k} {len(v)}\n'+''.join(row+'\n' for row in v) for k,v in sorted(values.items()))
