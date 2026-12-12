import unittest
from unittest.mock import patch

import cv2
import numpy as np

from opening_pickup import exchanges, review_pickup


class PickupTest(unittest.TestCase):
    def test_registration_removes_rigid_motion_but_retains_persistent_sticker_exchange(self):
        base = np.zeros((90, 100), np.uint8)
        for i, label in enumerate((3, 4, 5)):
            base[20:40, 15+21*i:35+21*i] = label
            base[42:62, 15+21*i:35+21*i] = 1
        body = np.float32([[1, 0, 6], [0, 1, -4]])

        def shifted(offset, layer):
            image = base.copy()
            image[20:40] = np.roll(image[20:40], layer, axis=1)
            fit = body.copy()
            fit[:, 2] *= offset
            return cv2.warpAffine(image, fit, base.shape[::-1], flags=cv2.INTER_NEAREST)

        def observed(a, b):
            return exchanges([base, shifted(1, a), shifted(2, b)], body, body, [45, 40], 20)

        self.assertFalse(observed(0, 0))
        self.assertFalse(observed(8, 0))
        self.assertTrue(any(v[0] > .1 and v[1] == 4 and v[2] == 3 for v in observed(8, 16)))

    def test_hand_covering_stickers_cannot_supply_a_layer_exchange(self):
        board = np.full((60, 80), 4, np.uint8)
        hand = board.copy()
        hand[:, 20:60] = 2
        identity = np.eye(2, 3)
        self.assertFalse(exchanges([board, hand, hand], identity, identity, [40, 30], 15))

    def test_verified_onset_and_negative_windows_skip_native_review(self):
        weak = dict(onset=[12, 13], driver='L3', bilateralReview=dict(hand=[0, 0], finger={'L3': 0}))
        with patch('opening_pickup.native_frames') as decode:
            for obs, result in (({'measured': [12, 13]}, weak), ({}, dict(weak, onset=None)),
                                ({}, dict(weak, padDepartureReview={}))):
                self.assertIs(review_pickup(obs, result, 'source', None), result)
            decode.assert_not_called()
