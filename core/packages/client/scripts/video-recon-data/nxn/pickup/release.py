"""Look for the cube moving back toward the table after sustained handling.

This sets the region to inspect for the last solved grid. It does not set
the final state or trim video frames. Refuse a guess without a clear return.
"""
import numpy as np


def return_to_table(record):
    boxes = np.asarray(record['boxes'], dtype=float)
    frame_rate = record['source']['fps']
    hold = record['hold']
    start = hold['lastStill']
    n = len(boxes)
    origin = np.array(hold['origin'])
    centers = boxes[:, :2] + boxes[:, 2:] * .5
    middle = centers[start + (n-start)//4:start + (n-start)*2//3]
    if len(middle) < frame_rate:
        return None
    hands = np.median(middle, axis=0)
    axis = hands - origin
    distance = np.linalg.norm(axis)
    if distance < 1.5 * record['medianWidth']:
        return None
    if np.median(np.linalg.norm(middle-hands, axis=1)) > distance * .25:
        return None
    pos = (centers - origin) @ axis / (distance * distance)
    before = round(frame_rate * .65)
    after = round(frame_rate * .3)
    for i in range(start + (n-start)//2, n-after):
        if pos[i] > .58 or pos[i-1] <= .58:
            continue
        if np.median(pos[i-before:i]) < .78 or np.median(pos[i:i+after]) > .48:
            continue
        return dict(frame=i, sourceFrame=record['first']+i,
                    home=origin.tolist(), held=hands.tolist(), displacement=float(distance))
    return None

