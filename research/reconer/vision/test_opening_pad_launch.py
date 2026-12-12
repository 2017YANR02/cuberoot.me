import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import cv2
import numpy as np

from opening_pad_launch import loaded_digit, row_departure


class PadLaunchTest(unittest.TestCase):
    def test_relative_row_persists_after_body_translation(self):
        palette = [(25, 45, 215), (50, 195, 45), (220, 55, 30), (25, 200, 210)]
        def frame(shift, offset):
            image = np.full((128, 128, 3), 32, np.uint8)
            for row in range(4):
                for col in range(4):
                    x = 19+20*col+shift+(offset if row < 2 else 0)
                    y = 20+20*row
                    cv2.rectangle(image, (x, y), (x+15, y+15), palette[(row+col)%4], -1)
            return image

        def departed(first, second):
            return row_departure([frame(0, 0), frame(1, 0), frame(3, first), frame(5, second)],
                                 np.array([60., 60.]), 17.)
        self.assertTrue(departed(5, 10))
        self.assertFalse(departed(0, 0))
        self.assertFalse(departed(5, 0))

    def test_retiming_a_named_pad_requires_lift_relative_to_the_same_sticker(self):
        size = np.array([100, 100])
        paths = [Path(f"{i}.png") for i in range(6)]
        def sticker(x):
            return SimpleNamespace(center=np.array([x, 50]), area=100, color=1)
        # The held body translates ten pixels during the second exposure only.
        tables = [[sticker(x)] for x in (50, 60, 50, 50, 56, 62)]
        def registration(patch, neighbors, frame, pitch):
            dx = 10 if frame is tables[1] else 0
            return np.array([[1., 0., dx], [0., 1., 0.]])
        def review(second_tip, digit='L2'):
            poses = {}
            for path, x in zip(paths, [56, second_tip, 60, 50, 56, 62]):
                view = {'L2': [[x/100, .5]]*4, 'L3': [[.55, .7]]*4}
                poses[path.stem] = {'original': view, 'reflected': view}
            return loaded_digit(tables[2:], poses, paths[2:], size, np.array([50, 50]),
                                preparation=list(zip(paths[:3], tables[:3])), previous_driver=digit)
        with patch('opening_pad_launch.body_registration', side_effect=registration):
            self.assertEqual(review(76), 'L2')
            self.assertIsNone(review(66))  # Apparent lift comes from the moving body.
            self.assertIsNone(review(76, 'L3'))
            tables[1][0] = sticker(66)  # This sticker already left the registered body.
            self.assertIsNone(review(76))
