import unittest

import numpy as np

from opening_sticker_exchange import Patch, changed_slot


class StickerExchangeTest(unittest.TestCase):
    def test_outer_sticker_crosses_a_slot_during_body_motion(self):
        def frame(shift, travel):
            patches = [Patch(color, np.array([x+shift, y], float), 64)
                       for x, y, color in [(16, 0, 1), (28, 0, 6), (16, 12, 3),
                                           (28, 12, 2), (16, 24, 4), (28, 24, 1),
                                           (4, 12, 3)]]
            patches.append(Patch(5, np.array([4+shift, travel], float), 64))
            return patches

        before = [frame(0, 0), frame(2, 0)]
        self.assertTrue(changed_slot([*before, frame(4, 6), frame(6, 12)]))
        self.assertFalse(changed_slot([*before, frame(4, 0), frame(6, 0)]))
        self.assertFalse(changed_slot([*before, frame(4, 6), frame(6, 0)]))
