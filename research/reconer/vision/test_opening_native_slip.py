from pathlib import Path
import unittest
from unittest.mock import MagicMock, patch

import cv2
import numpy as np

from opening_native_slip import eligible, native_crossing, native_frames, review_native_slip


class NativeSlipTest(unittest.TestCase):
    def test_only_the_matching_source_crop_and_exposures_are_used(self):
        rng = np.random.default_rng(23)
        raw = [rng.integers(0, 256, (60, 100, 3), dtype=np.uint8) for _ in range(2)]
        small = [cv2.resize(im[8:48, 7:87], (40, 20), interpolation=cv2.INTER_AREA) for im in raw]
        paths = [Path('010.png'), Path('011.png')]
        def decode(scoring):
            cap = MagicMock()
            cap.read.side_effect = [(True, im) for im in raw]
            with patch('opening_native_slip.cv2.VideoCapture', return_value=cap), \
                 patch('opening_native_slip.cv2.imread', side_effect=scoring):
                result = native_frames('capture.mp4', (7, 8, 80, 40), paths)
            cap.release.assert_called_once()
            cap.set.assert_called_once_with(cv2.CAP_PROP_POS_FRAMES, 10)
            return result
        self.assertEqual(len(decode(small)), 2)
        self.assertEqual(decode(small[::-1]), [])

    def test_relative_layer_travel_survives_whole_cube_translation(self):
        # Six colored pieces on each half leave corners on both sides of the seam.
        def frame(i, turn):
            image = np.zeros((180, 280, 3), np.uint8)
            for y in range(4):
                for x in range(6):
                    col = (0, 60 + 18*x, 225) if y%2 else (230, 80 + 12*x, 20)
                    dx = i + (max(0, i-5)*3 if turn and y < 2 else 0)
                    xx, yy = 32+32*x+dx, 20+34*y
                    cv2.rectangle(image, (xx, yy), (xx+24, yy+24), col, -1)
            return image
        for moving in (False, True):
            images = [frame(i, moving) for i in range(11)]
            gray = [cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) for im in images]
            self.assertEqual(native_crossing(images, gray, 0, 10, False), 5 if moving else None)

    def test_a_separate_confirmed_onset_is_preserved(self):
        result = dict(onset=[12, 13], driver='L2', bilateralReview={'hand': [0, 0]},
                      padFollowReview={'previousDriver': None})
        self.assertTrue(eligible(result))
        result['earlyContactReview'] = {'previousOnset': [19, 20]}
        self.assertIs(review_native_slip({}, result, 'unneeded', None), result)
