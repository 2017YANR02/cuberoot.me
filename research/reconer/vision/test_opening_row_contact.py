import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np

from opening_row_contact import contacting_digit, review_missing_row
from opening_stroke import OpeningModel


class RowContactTest(unittest.TestCase):
    def test_named_digit_requires_two_agreeing_views_before_the_turn(self):
        paths = [Path('10.png'), Path('11.png')]
        size = np.array([100, 100])
        def finger(x, y):
            return [None, None, [(x-14)/100, y/100], [x/100, y/100]]
        view = {'R2': finger(30, 45), 'R3': finger(30, 65), 'L2': finger(72, 48)}
        poses = {p.stem: {k: dict(view) for k in ('original', 'reflected')} for p in paths}
        endpoint = np.array([32., 45.])
        self.assertEqual(contacting_digit(endpoint, 13, poses, paths, size), 'R2')
        poses['10']['reflected']['R3'] = finger(29, 45)
        self.assertIsNone(contacting_digit(endpoint, 13, poses, paths, size))
        poses['10']['reflected'] = dict(view)
        self.assertIsNone(contacting_digit(np.array([28., 45.]), 13, poses, paths, size))

    def test_row_recovery_preserves_explicit_vetoes(self):
        obs = dict(rgb_paths=[], corner_start=None, measured=None)
        veto = dict(onset=None, driver=None, bodyReview={'evidence': 'common-motion'})
        with patch('opening_row_contact.native_frames') as read:
            self.assertIs(review_missing_row(obs, veto, None, None), veto)
            read.assert_not_called()

    def test_lag_review_requires_quiet_at_both_scales_and_a_later_trigger(self):
        model = OpeningModel.__new__(OpeningModel)
        model.policy = dict(lag=1, onset=.4)
        model.locator = None
        quiet, launch = (0., 0., .007, .009), (0., 0., .08, .09)
        obs = dict(numbers=np.arange(6), body_trace=[quiet, quiet, None, launch, launch],
                   rgb_paths=[Path(str(i)) for i in range(6)])
        original = dict(onset=[1, 2], driver='R2')
        images = [np.zeros((32, 48, 3), np.uint8)]*5
        with patch('opening_stroke.temporal_motion'), patch('opening_stroke.probability'), \
             patch('opening_stroke.event', return_value=2), patch('opening_stroke.native_frames', return_value=images):
            with patch('opening_stroke.sticker_body_motion', side_effect=[quiet, quiet, launch, None]):
                result = model._review_classifier_lag(obs, original, None, None)
                self.assertEqual((result['onset'],result['driver']), ([2, 3], 'R2'))
            with patch('opening_stroke.sticker_body_motion', side_effect=[quiet, launch, launch, launch]):
                self.assertIs(model._review_classifier_lag(obs, original, None, None), original)
            with patch('opening_stroke.sticker_body_motion', side_effect=[quiet, quiet, None, launch]):
                self.assertIs(model._review_classifier_lag(obs, original, None, None), original)
