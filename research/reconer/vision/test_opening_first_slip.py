import unittest
from unittest.mock import patch

import numpy as np

from opening_first_slip import adjacent_travel, registered_digit, review_first_slip, sustained_start


class FirstSlipTests(unittest.TestCase):
    def test_two_upper_regions_must_move_relative_to_a_supported_base(self):
        src = np.float32([(x, y) for x in range(0, 90, 10) for y in range(0, 90, 10)])
        dst = src + [2., -3.]
        def measure():
            return adjacent_travel((src, dst.astype(np.float32), 10.))

        self.assertAlmostEqual(measure(), 0.)
        dst[(src[:, 1] < 40) & (src[:, 0] > 40)] += [1., 0.]
        self.assertAlmostEqual(measure(), 0.)
        dst[(src[:, 1] < 40) & (src[:, 0] <= 40)] += [1., 0.]
        self.assertAlmostEqual(measure(), .1)

    def test_early_transient_and_context_are_not_reported_as_start(self):
        frames = list(range(18))
        travel = {5:.04, 8:.032, 9:.035, 10:.04, 11:.08, 12:.09, 13:.12, 14:.13}
        with patch('opening_first_slip.sticker_tracks', side_effect=lambda a,b:travel.get(b-1,0.)), \
             patch('opening_first_slip.adjacent_travel', side_effect=lambda value:value):
            self.assertEqual(sustained_start(frames, 5, 15), 8)
            self.assertIsNone(sustained_start(frames, 9, 15))
            travel[11] = 0.
            self.assertIsNone(sustained_start(frames, 5, 15))

    def test_crop_chirality_and_ambiguous_roots(self):
        index = np.array([[.2,.4],[.4,.4],[.5,.4],[.6,.4]])
        middle = index + [0.,.15]
        full = dict(L2=index,L3=middle,R2=1-index,R3=1-middle)
        crop = dict(R2=index+.02,R3=middle+.02)
        size = np.array([240,160])
        self.assertEqual(registered_digit(crop, 'R2', full, size), 'L2')
        self.assertIsNone(registered_digit(crop, 'R2', dict(full,R2=index,R3=middle), size))

    def test_an_existing_event_is_required(self):
        result = dict(onset=None, driver=None)
        self.assertIs(review_first_slip({}, result), result)
