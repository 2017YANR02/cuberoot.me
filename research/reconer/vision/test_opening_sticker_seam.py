import unittest
from pathlib import Path
from unittest.mock import patch

import cv2
import numpy as np

from opening_sticker_seam import (accelerating_turn, advancing_at, confirmed_slip, eligible,
                                 missing_start, neighbors, review_sticker_seam)


class StickerSeamTest(unittest.TestCase):
    def test_separation_is_measured_in_the_held_stickers_coordinates(self):
        low = np.float32([[0, 50], [40, 50], [40, 90], [0, 90]])
        high = low - [0, 43]
        initial = {0: low, 1: high.astype('float32')}
        pair, = neighbors(initial)

        def views(turn):
            result = []
            for i in range(14):
                camera = cv2.getRotationMatrix2D((20., 65.), i, 1+.015*i)
                camera[:, 2] += [2*i, i]
                result.append({key: cv2.transform((quad + np.float32(
                    [max(0, i-4)*5 if turn and key == 1 else 0, 0]))[None], camera)[0]
                    for key, quad in initial.items()})
            return result
        self.assertIsNone(confirmed_slip(views(False), 0, pair))
        self.assertIsNotNone(confirmed_slip(views(True), 0, pair))
        self.assertIsNotNone(confirmed_slip(views(True), 0, pair, reported=7))
        self.assertIsNone(confirmed_slip(views(True), 0, pair, reported=3))
        self.assertIsNone(confirmed_slip(views(True), 0, pair, reported=13))

    def test_contact_then_release_and_reverse_motion(self):
        self.assertFalse(advancing_at([0, .12, .13, .12, .55, .67, .72], 2, 1))
        self.assertFalse(advancing_at([0, .16, .30, .12, .54, .60, .68], 1, 1))
        self.assertTrue(advancing_at([0, -.16, -.30, -.48, -.62, -.71], 1, -1))

    def test_two_agreeing_geometric_observations_preserve_the_original_time(self):
        onset = [10, 11]
        paths = [Path(f'{n:03}.png') for n in range(24)]
        obs = dict(rgb_paths=paths, measured=onset, corner_start=onset)
        result = dict(onset=onset, driver=None)
        with patch('opening_sticker_seam.native_frames') as decode:
            self.assertIs(review_sticker_seam(obs, result, 'video', None), result)
            decode.assert_not_called()
        self.assertFalse(eligible(dict(result, nativeSlipReview={})))

    def test_a_single_reference_cannot_create_a_turn(self):
        tracks = [{} for _ in range(20)]
        fake_pair = (0, 1, 2, 3, 4, 5)
        with patch('opening_sticker_seam.sticker_tracks', return_value=tracks), \
             patch('opening_sticker_seam.neighbors', return_value=[fake_pair]), \
             patch('opening_sticker_seam.confirmed_slip', return_value=(10, None)), \
             patch('opening_sticker_seam.seam_start', side_effect=lambda g, tr, ref, *args: 9 if ref == 3 else None):
            self.assertIsNone(missing_start(tracks, tracks, 8))

    def test_disputed_onset_checks_both_reference_phases(self):
        tracks = [{} for _ in range(24)]
        pair = (0, 1, 2, 3, 4, 5)
        def propose(refs):
            with patch('opening_sticker_seam.sticker_tracks', return_value=tracks), \
                 patch('opening_sticker_seam.neighbors', return_value=[pair]), \
                 patch('opening_sticker_seam.confirmed_slip', return_value=(16, None)), \
                 patch('opening_sticker_seam.seam_start', side_effect=lambda g, tr, ref, *args: 12 if ref in refs else None):
                return missing_start(tracks, tracks, 8, reported=15)
        self.assertEqual(propose({4, 6}), 12)
        self.assertEqual(propose({3, 5}), 12)
        self.assertIsNone(propose({4, 5}))
        self.assertIsNone(propose({9, 11}))

    def test_a_single_angular_reference_cannot_advance_a_confirmed_finger(self):
        views = [None]*10
        with patch('opening_sticker_seam.sticker_corners', return_value=(None, 100)), \
             patch('opening_sticker_seam.relative_angle', side_effect=[.1, .4, 2.3, 6., .1, .4, 1.6, 3.]):
            self.assertFalse(accelerating_turn(views, views, 8))
        self.assertFalse(eligible(dict(onset=[4, 5], driver='L2', localContactReview={})))

    def test_rotating_face_requires_independent_side_support(self):
        from opening_sticker_seam import rotating_face_start
        square = np.float32([[0, 0], [10, 0], [10, 10], [0, 10]])
        tiles = [square + np.float32([x, 40]) for x in (30, 45, 60)]
        tracks = []
        for angle in (0, 0, 0, 3, 9, 15, 23):
            fit = cv2.getRotationMatrix2D((50, 50), angle, 1.)
            tracks.append({i: cv2.transform(q[None], fit)[0] for i, q in enumerate(tiles)})
        with patch('opening_sticker_seam.sticker_tracks', return_value=tracks):
            self.assertIsNone(rotating_face_start([None]*7, [None]*7, 2))
            with patch('opening_sticker_seam.held_side', return_value=True):
                self.assertEqual(rotating_face_start([None]*7, [None]*7, 2), 2)
