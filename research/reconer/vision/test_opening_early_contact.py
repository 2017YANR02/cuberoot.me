import unittest
from unittest.mock import patch

import numpy as np

from opening_early_contact import gradual_departure, possible_late_peak, review_early_contact, stable_hand


class EarlyContactTest(unittest.TestCase):
    def test_handoff_requires_a_new_short_reference_after_first_displacement(self):
        # A movement in the long reference can persist for several exposures
        # even after the hand has settled. Only the second departure grows.
        values = {8: (.04, .04, 0, 0), 9: (0, 0, .05, .05), 10: (0, 0, .06, 0),
                  11: (.04, .04, 0, 0), 12: (.04, .04, .04, 0), 13: (.04, .04, .05, 0)}
        def strength(i, lag):
            return values.get(i, (0, 0, 0, 0))[lag-2]
        self.assertEqual(gradual_departure(8, 20, strength), 11)
        self.assertIsNone(gradual_departure(12, 20, strength))

    def test_preserves_static_and_independently_supported_events(self):
        raw = dict(onset=[18, 19], driver='R2', bilateralReview=dict(hand=[0., 0.]))
        self.assertTrue(possible_late_peak(raw))
        for other in (dict(onset=None), dict(firstSlipReview={}), dict(stickerProposal={}),
                      dict(bilateralReview=dict(hand=[.4, 0.]))):
            self.assertFalse(possible_late_peak(dict(raw, **other)))
        self.assertIs(review_early_contact(dict(prefix_paths=[]), raw), raw)
        self.assertIs(review_early_contact(dict(prefix_paths=['x'], corner_start=2), raw), raw)

    def test_hand_registration_requires_one_continuous_chain(self):
        finger = [[.3, .2], [.5, .3], [.6, .35], [.7, .40]]
        middle = [[.35, .3], [.5, .4], [.6, .45], [.7, .48]]
        left = dict(L2=finger, L3=middle)
        right = dict(R2=finger, R3=middle)
        views = [dict(original=v, reflected=left) for v in (right, right, left, left)]
        images = [np.zeros((30, 40, 3), np.uint8)]*4
        with patch('opening_early_contact.tracked_joints', return_value=np.ones((1, 3), bool)):
            self.assertEqual(stable_hand(images, views, '2'), 'L')
            both = dict(original={**left, **right}, reflected=left)
            self.assertIsNone(stable_hand(images, [both, *views[1:]], '2'))
            self.assertIsNone(stable_hand(images, [views[0]]*4, '2'))
        with patch('opening_early_contact.tracked_joints', return_value=np.zeros((1, 3), bool)):
            self.assertIsNone(stable_hand(images, views, '2'))
