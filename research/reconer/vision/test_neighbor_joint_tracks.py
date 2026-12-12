import unittest
from importlib.util import find_spec

import numpy as np


@unittest.skipUnless(find_spec("cv2"), "requires optical flow")
class NeighborTracksTests(unittest.TestCase):
    def test_flexion_must_separate_the_neighbor_and_follow_the_pad(self):
        from neighbor_joint_tracks import matches_pad

        def path(x, speed):
            return np.array([[x + t * speed, 0] for t in range(4)])

        tracks = dict(pip=path(10, 0.6), dip=path(12, 0.9), neighborPip=path(20, 0.2))
        body = np.array([0.5, 0])
        self.assertTrue(matches_pad(dict(joints=tracks), body, np.array([2, 0])))
        self.assertFalse(matches_pad(dict(joints=tracks), body, np.array([-2, 0])))
        tracks["neighborPip"] = path(20, 0.6)
        self.assertFalse(matches_pad(dict(joints=tracks), body, np.array([2, 0])))
        del tracks["neighborPip"]
        self.assertFalse(matches_pad(dict(joints=tracks), body, np.array([2, 0])))

    def test_later_layer_evidence_requires_an_adjacent_exposure_in_the_same_window(self):
        from pad_track_contact import next_exposure

        row = dict(frame=6, ptsMs=200)
        window = dict(maxGapMs=50, frames=[row, dict(frame=7, ptsMs=240)])
        self.assertEqual(next_exposure(window, 6)["frame"], 7)
        window["frames"][1]["ptsMs"] = 275
        self.assertIsNone(next_exposure(window, 6))
        window["frames"][1] = dict(frame=8, ptsMs=240)
        self.assertIsNone(next_exposure(window, 6))

    def test_reappearing_neighbor_pad_must_be_visible_and_clear_of_the_seat(self):
        from unittest.mock import patch
        from pad_track_contact import PAD_SIZE, PadTrackReferences, model_xy

        refs = PadTrackReferences.__new__(PadTrackReferences)
        black = np.zeros((PAD_SIZE[1], PAD_SIZE[0]), np.uint8)
        neighbor = black.copy()
        neighbor[30:34, 40:45] = 1
        refs.neighbor_regions = np.array([[black, neighbor], [black, neighbor]])
        refs.seated_regions = np.array([neighbor, neighbor])
        rgb = np.zeros((*black.shape, 3), np.uint8)
        refs.pad_images = np.array([[rgb, rgb], [rgb, rgb]])
        refs.seated_images = [rgb, rgb]
        views = [dict(reference=0), dict(reference=1)]

        def still(points, *_):
            return points.copy(), np.ones(len(points), bool)

        def visible(ref, mask, target, reg):
            return mask, None

        with (
            patch("pad_track_contact.transport", side_effect=still),
            patch("pad_track_contact.area_mask", side_effect=visible),
        ):
            center = model_xy(np.array([60, 40])).tolist()
            a = dict(frames=list(range(6)), seat=center, approach=dict(end=[center] * 6))
            self.assertTrue(refs.clear_neighbor_pad(views, [rgb] * 6, None, a))
            self.assertEqual(a["neighborPad"]["frames"], [2, 3])
            a["seat"] = model_xy(np.array([42, 32])).tolist()
            a["approach"]["end"] = [a["seat"]] * 6
            self.assertFalse(refs.clear_neighbor_pad(views, [rgb] * 6, None, a))
            refs.seated_regions[:] = 0
            self.assertFalse(refs.clear_neighbor_pad(views, [rgb] * 6, None, a))

    def test_distal_path_and_support_pad_when_proximal_track_is_hidden(self):
        from neighbor_joint_tracks import distal_matches_pad, paired_pad_order

        def line(x, y, dx):
            return np.array([[x + dx * t, y] for t in range(4)])

        v = dict(joints=dict(dip=line(20, 20, 1), neighborPip=line(6, 34, 0)))
        app = dict(start=[[22, 18]], end=[[25, 18]])
        self.assertTrue(distal_matches_pad(v, np.zeros(2), app, 12))
        v["joints"]["neighborPip"] = line(6, 34, 1)
        self.assertFalse(distal_matches_pad(v, np.zeros(2), app, 12))
        v["joints"]["pip"] = line(14, 20, 1)
        v["neighborDip"] = line(8, 32, 1)
        active, support = np.array([27, 19]), np.array([15, 30])
        self.assertTrue(paired_pad_order(v, active, support, 12))
        self.assertFalse(paired_pad_order(v, support, active, 12))

    def test_planted_support_requires_connected_visible_texture_separate_from_driver(self):
        from pad_track_contact import resting_neighbor_core

        shape = (20, 32)
        prior = np.zeros(shape, np.uint16)
        prior[8:14, 12:18] = 3
        core = np.zeros_like(prior)
        core[10:12, 14:16] = 3
        image = np.zeros((*shape, 3), np.uint8)
        image[8:14, 12:18] = 110
        check = dict(approach=dict(start=[[3, 5]], end=[[8, 5]]))
        views = [dict(body=np.zeros(2)) for _ in range(3)]

        def result(mask):
            return resting_neighbor_core([image] * 4, [prior, mask], mask, views, check)

        self.assertIsNotNone(result(core))
        scattered = np.zeros_like(core)
        scattered[8:14:2, 14:18:2] = 3
        self.assertIsNone(result(scattered))
        image[:] = 110
        self.assertIsNone(result(core))
