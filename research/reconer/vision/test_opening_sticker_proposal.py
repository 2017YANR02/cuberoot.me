import unittest
from pathlib import Path
from unittest.mock import patch

import cv2
import numpy as np

from opening_sticker_proposal import color_plane, continued_travel, first_departure, review_missing_turn


class MissingTurnTests(unittest.TestCase):
    def test_reference_agreement_temporal_persistence_and_window_start(self):
        trace = {6:(.05,.08), 8:(.05,0), 10:(.035,.04), 11:(0,.042),
                 12:(0,.07), 13:(.08,.12), 14:(.11,.13)}
        measure = lambda i: trace.get(i, (0.,0.))
        self.assertEqual(first_departure(5, 19, measure), 10)
        self.assertIsNone(first_departure(14, 19, measure))
        trace[11] = (0.,0.)
        self.assertIsNone(first_departure(5, 19, measure))

    def test_rigid_color_motion_produces_no_significant_relative_travel(self):
        image = np.full((160,240,3), 40, np.uint8)
        colors = [(249,246,240),(216,34,37),(33,160,70),(20,70,230),(240,209,30),(200,75,15)]
        for i in range(6):
            for j in range(5):
                x,y = 61+14*i,42+14*j
                cv2.rectangle(image,(x,y),(x+11,y+11),colors[(i+2*j)%6],-1)
        moved = cv2.warpAffine(image, np.float32([[1,0,3],[0,1,2]]), (240,160))
        result = color_plane(image,moved)
        self.assertIsNotNone(result)
        self.assertLess(result[0], .01)

    def test_gradual_shared_drift_and_a_single_lurch_do_not_confirm_a_turn(self):
        frames = list(range(10))
        with patch('opening_sticker_proposal.color_plane', return_value=None), \
             patch('opening_sticker_proposal.sticker_tracks', side_effect=lambda a,b:a), \
             patch('opening_sticker_proposal.adjacent_travel') as step:
            step.side_effect = [.015]*4 + [.8] + [.015]*4
            self.assertFalse(continued_travel(frames, 0))
            step.side_effect = [.012,.018,.033,.050,.080,.085,.045,.020,.008]
            self.assertTrue(continued_travel(frames, 0))

    def test_preexisting_calls_and_missing_exposures_remain_intact(self):
        prior = dict(onset=[12,13], driver=None)
        self.assertIs(review_missing_turn({}, prior), prior)
        absent = dict(onset=None,driver=None)
        paths = [Path(f'{i:03}.png') for i in range(1,18) if i!=9]
        self.assertIs(review_missing_turn(dict(rgb_paths=paths), absent), absent)

    def test_motion_alone_is_insufficient_and_context_cannot_supply_the_event(self):
        paths = [Path(f'{i:03}.png') for i in range(30)]
        obs = dict(prefix_paths=paths[:8],rgb_paths=paths[8:])
        absent = dict(onset=None,driver=None)
        def fake_frame(path):
            return np.full((16,16,3), int(path.stem)*7, np.uint8)
        with patch('opening_sticker_proposal.load_rgb',side_effect=fake_frame), \
             patch('opening_sticker_proposal.first_departure',return_value=12) as find, \
             patch('opening_sticker_proposal.native_proposals',return_value={}):
            self.assertIs(review_missing_turn(obs,absent),absent)
            self.assertEqual(find.call_args.args[:2], (8,29))
