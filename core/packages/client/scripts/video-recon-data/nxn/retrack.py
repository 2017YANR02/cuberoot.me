"""Recover a failed crop from the full-frame survey, without looking at moves.

The first pass may prefer a spare on the mat, or limit a panning shot to the
region the hands occupy later. Use a continuous path through *all* detections
as a second opinion. Keep the close crop everywhere except supported gaps.
"""
from pathlib import Path
import argparse
import json

import numpy as np


def survey_path(rows, original, width, times):
    # A low-scoring virtual node at the first-pass center allows the path to
    # cross missed detections. It never counts as evidence for a correction.
    layers, links = [], []
    for j, row in enumerate(rows):
        choices = [(x, y, max(a, b), p) for x, y, a, b, p in row
                   if p >= .12 and .5*width <= max(a, b) <= 1.65*width and min(a, b) >= .42*max(a, b)]
        nodes = np.array([(*original[j], width, 0), *choices], float)
        near = np.linalg.norm(nodes[:, :2]-original[j], axis=1)/width
        # Detector scores alone need not distinguish two legitimate cubes.
        # A preference for the close crop is deliberately weak across a jump.
        merit = nodes[:, 3] - .23*np.abs(np.log(nodes[:, 2]/width)) + .06*np.exp(-near**2)
        merit[0] = .32
        if layers:
            prior = layers[-1]
            length = np.linalg.norm(prior[:, None, :2]-nodes[None, :, :2], axis=2)/width
            normalized = length/max(.5, (times[j]-times[j-1])*25)
            movement = np.minimum(2.9, .36*normalized+1.5*np.maximum(0., normalized-.28))
            variation = np.abs(np.log(prior[:, None, 2]/nodes[None, :, 2]))
            costs = scores[:, None]-movement-.14*variation
            links.append(np.argmax(costs, axis=0))
            merit += np.max(costs, axis=0)
        layers.append(nodes)
        scores = merit
    path = [int(np.argmax(scores))]
    for prev in reversed(links):
        path.append(int(prev[path[-1]]))
    return np.array([r[k] for r, k in zip(layers, reversed(path))])


def recover(record, overview):
    if record['samples'] != overview['indices'] or len(overview['candidates']) != len(record['samples']):
        raise ValueError('The survey must come from the same frame range')
    if 'surveyRecovery' in record:
        return record
    first = record['first']
    ids = np.asarray(record['samples'])-first
    stamps = np.asarray(record['time'])
    boxes = np.asarray(record['boxes']).copy()
    if len(boxes) != len(stamps) or np.any(np.diff(stamps) <= 0):
        raise ValueError('A full, strictly increasing frame timeline is required')
    scale = record['samplingScale']
    width = float(record['medianWidth'])
    original = boxes[ids, :2]+boxes[ids, 2:]*.5
    q = survey_path(overview['candidates'], original*scale, width*scale, stamps[ids])
    full, prob = q[:, :2]/scale, q[:, 3]
    gap = np.linalg.norm(full-original, axis=1)/width
    evidence = np.flatnonzero((prob > .4) & (gap > .47))
    events = []
    for section in np.split(evidence, np.flatnonzero(np.diff(evidence) > 4)+1):
        if len(section) < 4:
            continue
        a, b = int(section[0]), int(section[-1])
        if len(section) < .7*(b-a+1) or np.median(prob[section]) < .63:
            continue
        left, right = max(0, a-6), min(len(ids), b+7)
        support = np.flatnonzero(prob[left:right] >= .32)+left
        # Require both consistency and a large displacement. Avoid a weak
        # nearby alternative, even when it lasts a long time.
        elapsed = np.maximum(.5, 25*np.diff(stamps[ids[support]]))
        speeds = np.linalg.norm(np.diff(full[support], axis=0), axis=1)/(width*elapsed)
        if np.quantile(speeds, .95) > .54 or np.max(speeds) > 1.05:
            continue
        if np.median(gap[section]) < .78:
            continue
        before = np.arange(left, a)
        after = np.arange(b+1, right)
        anchored = (gap < .4) & (prob >= .4)
        if not (anchored[before].any() or anchored[after].any()):
            continue
        # When the camera pans into the solve, there need not be a preceding
        # anchor. Only update frames actually supported by the survey.
        def join_at(nearby, default):
            valid = nearby[anchored[nearby]]
            if not len(valid):
                return default
            # Connect at a measured point of agreement. A cut between
            # survey samples leaves a single interpolated frame on the spare.
            return int(valid[np.argmin(gap[valid])])
        start = join_at(before, a)
        end = join_at(after, b)
        target = np.arange(ids[start], ids[end]+1)
        points = np.array([np.interp(stamps[target], stamps[ids[support]], x) for x in full[support].T]).T
        for edge, inner in ((start, a), (end, b)):
            if edge != inner:
                blend = np.clip((stamps[target]-stamps[ids[inner]]) /
                                (stamps[ids[edge]]-stamps[ids[inner]]), 0, 1)
                points += blend[:, None]*(original[edge]-full[edge])
        side = boxes[target, 2:]
        size = np.array([record['source']['width'], record['source']['height']])
        boxes[target, :2] = np.clip(np.rint(points-.5*side), 0, size-side)
        events.append(dict(first=int(first+ids[start]), last=int(first+ids[end]), observations=len(section),
                           confidence=round(float(np.median(prob[section])), 3),
                           displacement=round(float(np.median(gap[section])), 2)))
    return {**record, 'boxes': boxes.tolist(), 'surveyRecovery': events}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('baseline', type=Path)
    parser.add_argument('retry', type=Path)
    args = parser.parse_args()
    if args.baseline.resolve() == args.retry.resolve():
        parser.error('Use a separate output directory to preserve the first run')
    def load(name):
        return json.loads((args.baseline/name).read_text())
    result = recover(load('boxes.json'), load('overview.json'))
    args.retry.mkdir(parents=True, exist_ok=True)
    with (args.retry/'boxes.json').open('x') as out:
        json.dump(result, out, separators=(',', ':'))
    print(json.dumps(result['surveyRecovery']))

