"""Recover low-confidence orange in the tracked 4x4 region."""
import cv2 as cv
import numpy as np


def rectangle(box, config, width, height):
    """Project a source box to the context image, retaining the crop origin."""
    x, y, side = box
    dw, dh = config['display']
    crop = config['crop']
    cx, cy = crop['x'] * dw, crop['y'] * dh
    sx = width / (dw * crop['width'])
    sy = height / (dh * crop['height'])
    x0 = max(0, round((x - cx) * sx))
    x1 = min(width, round((x + side - cx) * sx))
    y0 = max(0, round((y - cy) * sy))
    y1 = min(height, round((y + side - cy) * sy))
    return x0, y0, x1, y1


def tint(rgb, ink, rect, confidence):
    """Return a new ink plane. Never change a different labelled colour."""
    h, w = ink.shape
    result = ink.copy()
    x0, y0, x1, y1 = rect
    if x0 + 8 >= x1 or y0 + 8 >= y1:
        return result
    if not (0 <= x0 < x1 <= w and 0 <= y0 < y1 <= h):
        raise ValueError('Invalid 4x4 tracking rectangle')
    roi = np.s_[y0:y1, x0:x1]
    r = rgb[roi][:, :, :3]
    field = result[roi]
    p = cv.resize(confidence, (w, h), interpolation=cv.INTER_LINEAR)[roi]
    hue, sat, lum = cv.split(cv.cvtColor(r, cv.COLOR_RGB2HSV))
    red, green, blue = cv.split(r.astype('int16'))
    old = field & 15
    candidate = ((hue >= 6) & (hue <= 22) & (sat >= 121) & (lum > 146)
                 & (red - blue > 93) & (green - blue > 25))
    support = (p > .32) | ((sat >= 151) & (red - blue > 122) & (green - blue > 38))
    weight = np.round((sat.astype(float) - 116) * .15 + .5 + p * 4.6)
    value = (np.clip(weight, 2, 15).astype(np.uint8) << 4) + 4
    gain = candidate & support & ((old == 15) | ((old == 4) & (field < value)))
    field[gain] = value[gain]
    return result
