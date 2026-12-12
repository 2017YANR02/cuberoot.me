import hashlib
import json
import unittest
from importlib.util import find_spec
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np


@unittest.skipUnless(find_spec("cv2"), "requires optical flow")
class ReviewLayerTests(unittest.TestCase):
    def test_original_pixels_and_times_must_match(self):
        from review_layer import load_review

        with TemporaryDirectory() as temporary:
            folder = Path(temporary)
            image = folder / "007.png"
            image.write_bytes(b"original")
            row = dict(frame=7, ptsMs=98.0)
            w = dict(id="take/7", preFrames=[], frames=[row])
            fit = dict(row, sha256=hashlib.sha256(image.read_bytes()).hexdigest())
            (folder / "take%2F7.json").write_text(json.dumps(dict(id=w["id"], frames=[fit])))
            self.assertEqual(load_review(folder, w, folder), [fit])
            row["ptsMs"] += 5
            with self.assertRaises(ValueError):
                load_review(folder, w, folder)
            row["ptsMs"] -= 5
            image.write_bytes(b"different")
            with self.assertRaises(ValueError):
                load_review(folder, w, folder)

    def test_distinct_exposures_keep_original_frame_numbers(self):
        from knuckle_tracks import contact_frames
        from pad_track_contact import extended_frames
        from review_layer import paired_exposures

        fits = [dict(frame=20+i, ptsMs=i*16, width=160, height=100, sha256=str(i//2)) for i in range(16)]
        self.assertEqual(paired_exposures(fits[1:-1], 40), [0, 1, 3, 5, 7, 9, 11, 13])
        exposures = [fits[i]["frame"] for i in paired_exposures(fits, 40)]
        w = dict(frames=fits, maxGapMs=40, turnOnset=dict(frames=[27, 28], sourceExposureFrames=exposures))
        seq = contact_frames(w)
        self.assertEqual(seq, [21, 23, 25, 27, 28, 30])
        self.assertEqual(extended_frames(w, seq, 2), [*seq, 32, 34])
        w["turnOnset"]["frames"] = [28, 29]
        self.assertEqual(contact_frames(w), [])

    def test_duplicate_presentation_cannot_establish_rest_mid_turn(self):
        from review_layer import review_onset

        fits = [dict(frame=i+1, ptsMs=i*16, width=160, height=100, sha256=str(i//2), flag=True)
                for i in range(12)]
        for physical_speeds, expected in (([0, 0, .07, .14, .15], [6, 7]), ([.14]*5, None)):
            speeds = [0 if i % 2 == 0 else physical_speeds[i//2] for i in range(11)]
            w = dict(preFrames=[], frames=fits, maxGapMs=40,
                     turnOnset=dict(source="rgb-sticker-motion", frames=None, speeds=speeds))
            review_onset(w, None, fits)
            self.assertEqual(w["turnOnset"]["frames"], expected)
            self.assertEqual(w["turnOnset"]["sourceExposureFrames"], [1, 3, 5, 7, 9, 11])

    def test_double_cadence_requires_verified_continuity(self):
        from review_layer import paired_exposures

        fits = [dict(frame=i, ptsMs=i*16, width=160, height=100, sha256=str(i//2)) for i in range(12)]
        self.assertEqual(paired_exposures(fits, 40), list(range(0, 12, 2)))
        for change in (dict(width=140), dict(sha256="near"), dict(sha256=None), dict(ptsMs=150), dict(frame=7)):
            changed = list(fits)
            changed[5] = dict(fits[5], **change)
            self.assertEqual(paired_exposures(changed, 40), [])
        self.assertEqual(paired_exposures(fits, 22), [])
        self.assertEqual(paired_exposures([dict(row, sha256="still") for row in fits], 40), [])

    def test_rotation_requires_relative_layer_evidence(self):
        from review_layer import layer_geometry

        face = dict(face=4, layer=2, xy=[[10, 10], [20, 10], [20, 20], [10, 20]])
        fit = dict(
            valid=9,
            flag=None,
            axis=0,
            faces=[face],
            rigid=[face],
            width=160,
            height=100,
            angles=[0.0, 0.0, 0.0],
        )
        self.assertIsNotNone(layer_geometry(fit, dict(fit, angles=[0.0, 0.0, 10.0])))
        for changes in (
            dict(flag="occluded"),
            dict(axis=1),
            dict(angles=[7.0, 7.0, 7.0]),
            dict(angles=[10.0, 0.0, 10.0]),
            dict(angles=[0.0, 0.0, -79.0]),
        ):
            self.assertIsNone(layer_geometry(fit, dict(fit, **changes)))

    def test_observed_start_requires_relative_motion_after_rest(self):
        import cv2
        from review_layer import supported_start

        polygons = []
        for y in range(3):
            for x in range(3):
                p = np.float32([[0, 0], [18, 0], [18, 18], [0, 18]]) + [22 * x + 35, 22 * y + 20]
                p = p.astype("float32")
                motion = np.eye(3)
                motion[0, 2] = 3 if y == 0 else 0
                polygons.append((y == 0, p, np.eye(3), motion))

        def frame(offset, shift):
            image = np.zeros((110, 150, 3), np.uint8)
            for turning, p, _, _ in polygons:
                xy = np.int32(p + [shift + (offset if turning else 0), 0])
                cv2.fillConvexPoly(image, xy, (26, 190, 70))
            return image

        fits = [dict(axis=0)] * 4
        geom = (0, 10.0, polygons)
        self.assertIsNotNone(supported_start([frame(i, 0) for i in (-1, -1, 0, 3)], fits, geom))
        self.assertIsNone(supported_start([frame(0, i) for i in (-2, -1, 0, 3)], fits, geom))
        self.assertIsNone(supported_start([frame(i, 0) for i in (-4, -1, 0, 3)], fits, geom))

    def test_neighbor_rotation_requires_stationary_stickers_and_two_moving_intervals(self):
        import cv2
        from review_layer import rotating_sticker_field

        body = np.full((160, 180, 3), 12, np.uint8)
        layer = body.copy()
        colors = [(210, 45, 16), (17, 170, 39), (15, 60, 215), (230, 185, 18), (220, 220, 220)]
        for row in range(5):
            for col in range(3):
                canvas = layer if row < 3 else body
                x, y = 55 + 19 * col, 25 + 19 * row
                cv2.rectangle(canvas, (x, y), (x + 15, y + 15), colors[(col + 2 * row) % 5], -1)
                cv2.rectangle(canvas, (x + 3, y + 5), (x + 5, y + 7), (45, 45, 45), -1)
        fit = {"faces": [{"xy": [[36, 12], [128, 12], [128, 128], [36, 128]]}]}

        def render(angle, whole=False):
            mat = cv2.getRotationMatrix2D((81, 55), angle, 1)
            if whole:
                return cv2.warpAffine(np.maximum(layer, body), mat, (180, 160))
            return np.maximum(body, cv2.warpAffine(layer, mat, (180, 160)))

        seq = [render(a) for a in (0, 0, 4, 10)]
        self.assertIsNotNone(rotating_sticker_field(seq, fit))
        field = rotating_sticker_field(seq, fit, partial_surfaces=True, use_corners=True)
        self.assertIsNotNone(field)
        self.assertGreaterEqual(field[1]["movingStickers"], 4)
        roll = [render(a, whole=True) for a in (0, 0, 4, 10)]
        for partial in (False, True):
            self.assertIsNone(rotating_sticker_field(roll, fit, partial_surfaces=partial))
            self.assertIsNone(rotating_sticker_field(seq[:3] + [seq[2]], fit, partial_surfaces=partial))
        for frames in (roll, [seq[0]]*4, seq[:3] + [seq[2]]):
            self.assertIsNone(rotating_sticker_field(frames, fit, partial_surfaces=True, use_corners=True))
        for corners in (False, True):
            self.assertIsNone(rotating_sticker_field(seq, fit, exclude=np.uint8(layer.max(2) > 12), use_corners=corners))

    def test_finger_does_not_replace_resolved_vote(self):
        from review_layer import review_driving_finger

        vote = dict(candidate="L2", evidence="tracked")
        window = dict(strokeEvidence=dict(withLeadAndCurl=vote))
        review_driving_finger(window, None, None, None, {})
        self.assertIs(vote, window["strokeEvidence"]["withLeadAndCurl"])
        self.assertNotIn("reviewFingerAudit", window)

    def test_disagreement_requires_same_tissue_across_two_exposures(self):
        from unittest.mock import Mock, patch
        from review_layer import conflicting_identity
        from synthetic_fingers import SIZE

        points = [[10, 10], [10, 11], [11, 10], [11, 11], [12, 10], [12, 11]]
        chain = dict(
            finger="L2",
            sampleSize=SIZE,
            intervals=[
                dict(frames=[3, 4], start=points, end=points),
                dict(frames=[4, 5], start=points, end=points),
            ],
        )
        rgb = np.zeros((SIZE[1], SIZE[0], 3), np.uint8)
        own = np.ones(rgb.shape[:2], np.uint8)
        rival = own * 2
        bank = Mock()
        with patch("synthetic_fingers.image", return_value=(rgb, np.array(SIZE))):
            bank.predict.side_effect = [own, rival, own]
            self.assertIsNone(conflicting_identity(chain, Path("."), bank, None))
            bank.predict.side_effect = [own, rival, rival]
            witnesses = conflicting_identity(chain, Path("."), bank, None)
            self.assertEqual(list(witnesses), [4, 5])

    def test_lead_identity_rejects_a_visible_different_finger(self):
        from review_layer import carried_tissue
        from synthetic_fingers import SIZE

        rgb = np.full((SIZE[1], SIZE[0], 3), [170, 124, 97], np.uint8)
        flow = np.zeros((*rgb.shape[:2], 2), np.float32)
        a = dict(rgb=rgb, raw=np.ones(rgb.shape[:2], np.uint8))
        b = dict(a, fields=(flow, flow))
        xy = np.float32([[22, 25], [23, 25]])
        self.assertTrue(carried_tissue(a, b, xy, "L2")[1].all())
        b["raw"] = a["raw"] * 2
        self.assertFalse(carried_tissue(a, b, xy, "L2")[1].any())

    def test_late_axis_fit_rewinds_only_a_supported_start(self):
        import cv2
        from review_layer import delayed_layer_start

        tiles = []
        for y in range(3):
            for x in range(3):
                poly = np.float32([[0, 0], [16, 0], [16, 16], [0, 16]]) + np.float32(
                    [22 * x + 30, 22 * y + 24]
                )
                tiles.append(dict(face=3 * y + x, layer=2 if y == 0 else 1, xy=poly))

        def render(offset, shift=0):
            image = np.zeros((120, 160, 3), np.uint8)
            for tile in tiles:
                corners = tile["xy"] + [
                    shift + (offset if tile["layer"] == 2 else 0),
                    0,
                ]
                cv2.fillConvexPoly(image, np.int32(corners), (40, 190, 70))
            return image

        def pose(frame, axis, offset):
            return dict(
                frame=frame,
                valid=9,
                flag=None,
                axis=axis,
                rigid=tiles,
                width=160,
                height=120,
                angles=[0.0, 0.0, offset],
                faces=[dict(t, xy=t["xy"] + [offset if t["layer"] == 2 else 0, 0]) for t in tiles],
            )

        fits = [pose(i, i == 2, 4 if i == 4 else 0) for i in range(5)]
        # The fitted tile sites are in the penultimate exposure's coordinate system.
        frames = [render(i) for i in (-4, -4, -2, 0, 4)]
        evidence = delayed_layer_start(frames, fits)
        self.assertEqual(evidence[0]["poseFrames"], [3, 4])
        self.assertIsNone(delayed_layer_start([render(i) for i in (-7, -4, -2, 0, 4)], fits))
        self.assertIsNone(delayed_layer_start([render(0, i) for i in (-4, -4, -2, 0, 4)], fits))
        self.assertIsNone(delayed_layer_start([*frames[:-1], frames[-2]], fits))

    def test_stationary_body_requires_distinct_textures_and_measures_fractional_drift(self):
        import cv2
        from review_layer import stationary_body_anchors

        rng = np.random.default_rng(3)
        im = np.zeros((60, 80, 3), np.uint8)
        faces = []
        for i, x in enumerate((7, 36, 61)):
            polygon = np.float32([[x, 10], [x + 13, 10], [x + 13, 40], [x, 40]])
            im[10:41, x : x + 14, 1] = rng.integers(110, 185, (31, 14))
            faces.append((i == 2, polygon, None, None))
        shifted = cv2.warpAffine(im, np.float32([[1, 0, 0.125], [0, 1, 0]]), (80, 60))
        anchors = stationary_body_anchors([im, im, im, shifted], faces, 15.0)
        self.assertIsNotNone(anchors)
        self.assertGreater(np.median(anchors[-1, :, 0] - anchors[2, :, 0]), 0.04)
        self.assertIsNone(stationary_body_anchors([im] * 4, faces[:1], 15.0))
        moved = np.roll(im, 2, axis=1)
        self.assertIsNone(stationary_body_anchors([im, im, im, moved], faces, 15.0))
