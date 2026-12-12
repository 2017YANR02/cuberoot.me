import unittest
from pathlib import Path
from unittest.mock import patch

import cv2
import numpy as np

from opening_local_contact import competing_index, departure, disputed, registered_index, review_local_contact


class LocalContactTest(unittest.TestCase):
    def test_a_rigid_cube_does_not_create_an_onset(self):
        def sequence(turn):
            images = []
            for t in range(24):
                image = np.zeros((180, 280, 3), np.uint8)
                for row in range(4):
                    for col in range(6):
                        x = 32+32*col+t+(max(0, t-12)*4 if turn and row < 2 else 0)
                        y = 20+34*row
                        cv2.rectangle(image, (x, y), (x+24, y+24), (200, 90, 15), -1)
                images.append(image)
            gray = [cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) for im in images]
            return departure(images, gray, 8, 18)
        self.assertIsNone(sequence(False))
        self.assertEqual(sequence(True), 12)

    def test_onset_and_finger_require_independent_evidence(self):
        result = dict(onset=None, driver=None)
        obs = dict(rgb_paths=[Path(f'{i}.png') for i in range(24)])
        images = [np.zeros((30, 40, 3), np.uint8)]*24
        with patch('opening_local_contact.native_frames', return_value=images), \
             patch('opening_local_contact.departure', return_value=8), \
             patch('opening_local_contact.moving_pad', return_value=None):
            self.assertIs(review_local_contact(obs, result, 'source', None), result)
        self.assertFalse(disputed(dict(onset=[8, 9], driver='L2',
                                       bilateralReview={'finger': {'L2': 0}},
                                       nativeSlipReview={'previousOnset': [10, 11]})))


    def test_index_competition_requires_an_unresolved_hand_and_two_index_votes(self):
        result = dict(driver='R2', onset=[10, 11], votes={'R2': .53, 'L2': .46, 'R3': .16},
                      bilateralReview={'finger': {'R2': 0., 'L2': 0.}})
        self.assertEqual(competing_index(result), 'L2')
        self.assertIsNone(competing_index(dict(result, onset=None)))
        self.assertIsNone(competing_index(dict(result, padFollowReview={})))
        self.assertIsNone(competing_index(dict(result, votes={'R2': .53, 'L2': .46, 'L3': .50})))

    def test_crop_registration_works_through_a_hidden_tip_but_rejects_another_chain(self):
        pose = {'L2': [[.2, .3], [.4, .3], None, None],
                'L3': [None, [.4, .45], None, None]}
        other = dict(pose, L2=[[.2, .45], [.4, .45], None, None])
        size = np.array([240, 160])
        self.assertTrue(registered_index(pose, pose, 'L2', size))
        self.assertFalse(registered_index(other, pose, 'L2', size))
        self.assertFalse(registered_index({}, pose, 'L2', size))

    def test_pad_must_follow_the_moving_stickers_after_body_compensation(self):
        from opening_local_contact import follows_local_stickers
        src = np.float32([[0, 0], [0, 20], [20, 0], [20, 20], [60, 0], [60, 20]])
        body = np.float64([[1, 0, 7], [0, 1, -2]])
        target = src + np.float32([7, -2])
        pad = np.float32([12, 12])
        colored = np.ones(len(src), bool)
        self.assertFalse(follows_local_stickers(src, target, body, pad, 100, [5, 3], colored))
        target[:4] += [5, 3]
        self.assertTrue(follows_local_stickers(src, target, body, pad, 100, [5, 3], colored))
        self.assertFalse(follows_local_stickers(src, target, body, pad, 100, [0, 0], colored))

    def test_departure_needs_two_quiet_and_three_sustained_exposures(self):
        from opening_local_contact import sustained_displacement
        self.assertEqual(sustained_displacement([.2, .6, 2.3, 2.6, 4.1], 2), 2)
        self.assertIsNone(sustained_displacement([.1, .3, 2.6, .8, 4.1], 2))
        self.assertIsNone(sustained_displacement([.1, np.nan, 2.6, 2.7, 4.1], 2))

    def test_pad_departure_preserves_agreeing_sticker_timing_and_static_holds(self):
        from opening_local_contact import review_pad_departure
        obs = dict(corner_start=[11, 12], measured=[11, 12])
        for r in (dict(driver=None, onset=None), dict(driver='L2', onset=[11, 12], votes={})):
            with patch('opening_local_contact.native_frames') as decode:
                self.assertIs(review_pad_departure(obs, r, 'source', None), r)
                decode.assert_not_called()
