"""A turning corner pair must leave a neighboring surface attached to the body."""

import unittest

import cv2
import numpy as np

from opening_distal_drive import turning_face
from opening_sticker_exchange import sticker_regions


def material_exposure(green, blue, held, *, departing=False):
    image = np.zeros((100, 100), np.uint8)
    for position, radius, color in ((green, 6, 6 if departing else 3), (blue, 4, 4), (held, 5, 2)):
        x, y = position
        cv2.rectangle(image, (x - radius, y - radius), (x + radius, y + radius), color, -1)
    return image


class DistalDriveTests(unittest.TestCase):
    def test_turning_corners_require_an_independently_held_neighbor(self):
        held = (57, 34)
        rest = material_exposure((50, 30), (30, 50), held)
        start = material_exposure((50, 30), (30, 50), held, departing=True)
        for remaining, expected in ((held, True), ((46, 57), False)):
            finish = material_exposure((50, 50), (30, 30), remaining)
            fields = [rest, rest, start, finish, finish]
            tables = [sticker_regions(field, (np.array([45, 45]), 8)) for field in fields]
            with self.subTest(remaining=remaining):
                self.assertEqual(turning_face(tables, fields), expected)
