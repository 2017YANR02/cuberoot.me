import unittest
from importlib.util import find_spec
from unittest.mock import Mock, patch

import numpy as np


@unittest.skipUnless(find_spec("cv2"), "requires optical flow")
class ContactReviewTests(unittest.TestCase):
    def test_contact_hypothesis_requires_same_side_and_competing_finger(self):
        from pad_track_contact import witness_roles

        def view(cam, role, costs):
            return dict(
                camera=cam,
                role=role,
                roleCosts=costs,
                knuckles=[dict(following=10, samples=10)] * 2,
            )

        first = view("a", 4, {"3": 1.5})
        opposite = view("b", 2, {"3": 1.5})
        weak = view("b", 4, {"1": 1.5})
        for second, roles in (
            (opposite, []),
            (weak, []),
            (dict(first, camera="b"), [4]),
        ):
            self.assertEqual(witness_roles(dict(views=[first, second]), 3, False), roles)

    def test_additional_placements_preserve_a_competing_identity(self):
        from pad_track_contact import PadTrackReferences

        reviewer = PadTrackReferences.__new__(PadTrackReferences)
        reviewer.review_sequence = Mock()
        reviewer.contact_hypotheses = Mock()
        fallback = reviewer.fallback_contact_hypotheses = Mock()
        extra = fallback.fallback_contact_hypotheses = Mock()
        rows = [dict(frame=i, ptsMs=20*i) for i in range(1, 8)]
        window = dict(boundary="coarse", cubeGeometrySource="rgb-sticker-tracks",
                      turnOnset={"frames": [4, 5]}, preFrames=rows[:3], frames=rows[3:],
                      maxGapMs=40, strokeEvidence={"withLeadAndCurl": {"candidate": None}})

        def examine(status):
            def observe(w, *_):
                w["contactHypothesisAudit"] = [dict(status=status)]
            return observe

        reviewer.contact_hypotheses.review_hypotheses.side_effect = examine("tissue-track-lost")
        fallback.review_hypotheses.side_effect = examine("ambiguous-pad-identity")
        reviewer.discover_contact(window, None, None)
        extra.review_hypotheses.assert_not_called()
        self.assertEqual(window["contactHypothesisAudit"], [dict(status="ambiguous-pad-identity")])

    def test_identity_recheck_requires_independent_placements_on_the_same_track(self):
        from pad_track_contact import PadTrackReferences

        points = [[4, 5], [5, 5], [4, 6], [5, 6], [6, 5], [6, 6]]
        identity = dict(coverage=[[[1, 0], [1, 0], [1, 0]]], phaseVotes=[2, 2, 1])
        audit = dict(finger="R3", approach=dict(start=points), frames=list(range(6)), stickerPath=[points]*3,
                     neighborPad={"gap": 4}, identity=identity)
        step = dict(start=points, end=points)
        vote = dict(candidate="R3", alternatives=[dict(intervals=[step, step])])
        reviewer = PadTrackReferences.__new__(PadTrackReferences)

        def bank(camera, digit, shift=0):
            ref = Mock(fallback_contact_hypotheses=None)
            def observe(w, *_):
                moved = dict(step, end=(np.array(points) + shift).tolist())
                w["contactHypothesisAudit"] = [dict(finger=digit, status="accepted")]
                w["padTrackAudit"] = dict(audit, identity=dict(identity, cameras=[camera]))
                w["strokeEvidence"]["withLeadAndCurl"] = dict(candidate=digit, alternatives=[dict(intervals=[step, moved])])
            ref.review_hypotheses.side_effect = observe
            return ref

        for camera, digit, shift, expected in (("b", "R3", 0, "R3"), ("a", "R3", 0, None),
                                                ("b", "R2", 0, None), ("b", "R3", 10, None)):
            first = bank("a", "R3")
            first.fallback_contact_hypotheses = bank(camera, digit, shift)
            window = dict(contactHypothesisAudit=[dict(finger="R3", status="ambiguous-pad-identity")],
                          strokeEvidence={"withLeadAndCurl": {"candidate": None}})
            reviewer.recheck_identity(window, None, None, None, (audit, vote), first)
            self.assertEqual(window["strokeEvidence"]["withLeadAndCurl"]["candidate"], expected)

    def test_projection_must_agree_with_rotation_direction(self):
        from pad_track_contact import layer_witness

        poly = np.float32([[2, 2], [22, 2], [22, 22], [2, 22]])
        matrix = np.eye(3)
        turn = matrix.copy()
        turn[0, 2] = 3.0
        geom = (0, 8.0, [(True, poly, matrix, turn)])
        points = np.float32([[10, 10], [11, 12], [42, 42]])
        with patch("review_layer.layer_geometry", return_value=geom):
            result = layer_witness(
                {1: {}, 2: {}},
                [1, 2],
                points,
                np.float32([[2, 0], [-2, 0], [2, 0]]),
                np.ones(2),
                12,
            )
            np.testing.assert_array_equal(result, [True, False, False])
        with patch("review_layer.layer_geometry", return_value=None):
            self.assertIsNone(
                layer_witness(
                    {1: {}, 2: {}},
                    [1, 2],
                    points,
                    np.zeros_like(points),
                    np.ones(2),
                    12,
                )
            )

    def test_settled_layer_requires_two_observed_steps_after_reassignment(self):
        from pad_track_contact import settled_layer_patch

        points = np.float32([[10, 10], [11, 12]])
        motion = np.broadcast_to([2, 0], points.shape).copy()
        frames = [5, 6, 7, 8]
        fits = {f: dict(frame=f) for f in frames}
        images = [np.full((160, 240, 3), (30, 190, 40), np.uint8)] * 8
        poses = {5: (2, -6), 6: (0, 9), 7: (0, 12)}
        visible = np.array([True, True])

        def check():
            return settled_layer_patch(images, frames, fits, points, motion, None, 24, np.ones(2))

        with (
            patch("review_layer.layer_geometry", side_effect=lambda a, b: poses[a["frame"]]),
            patch("pad_track_contact.layer_witness", return_value=visible),
            patch("pad_track_contact.displacements", return_value=(None, None, np.zeros(2))),
            patch("pad_track_contact.transport", side_effect=lambda xy, *args: (np.float32(xy + motion), visible)),
        ):
            np.testing.assert_array_equal(check(), [True, True])
            visible[1] = False
            np.testing.assert_array_equal(check(), [True, False])
            poses[7] = (0, -12)
            self.assertIsNone(check())
            poses[7] = (2, 12)
            self.assertIsNone(check())
            self.assertIsNone(settled_layer_patch(images[:-1], frames, fits, points, motion, None, 24, np.ones(2)))

    def test_rejected_pad_needs_the_support_review(self):
        from pad_track_contact import PadTrackReferences

        refs = PadTrackReferences.__new__(PadTrackReferences)
        for audit in ({}, dict(views=[], decision="reidentified"), dict(views=[])):
            w = dict(
                knuckleTrackAudit=audit,
                strokeEvidence=dict(withLeadAndCurl=dict(candidate=None, alternatives=[dict(finger="R3")])),
            )
            refs.review_pad(w, None, None)
            self.assertIsNone(w["strokeEvidence"]["withLeadAndCurl"]["candidate"])

    def test_reference_seat_requires_registered_visible_tissue(self):
        from pad_track_contact import area_mask

        class Still:
            def fields(self, first, second):
                flow = np.zeros((*first.shape[:2], 2), np.float32)
                return flow, flow

        im = np.full((24, 30, 3), [170, 124, 97], np.uint8)
        region = np.zeros(im.shape[:2], np.uint8)
        region[10:15, 10:15] = 1
        center = np.array([13.0, 12.0])
        valid, seat = area_mask(im, region, im, Still(), center)
        self.assertEqual(valid.sum(), 25)
        np.testing.assert_allclose(seat, center)
        valid, seat = area_mask(im, region, np.zeros_like(im), Still(), center)
        self.assertEqual(valid.sum(), 0)
        self.assertIsNone(seat)

    def test_two_tracked_centers_match_direction_and_one_contains_contact(self):
        from pad_track_contact import observed_layer_witness

        body = {"a": [2, 18], "b": [22, 18], "c": [12, 25]}
        left = dict(
            body=body,
            upper={"u": [10, 9], "v": [21, 9]},
            upperContours={"u": [[[7, 6], [13, 6], [13, 12], [7, 12]]]},
        )
        right = dict(body=body, upper={"u": [13, 9], "v": [24, 9]})
        points = np.float32([[9, 9], [10, 8], [15, 10]])
        motion = np.float32([[3, 0], [-3, 0], [3, 0]])

        def witness():
            return observed_layer_witness([left, right], points, motion, np.ones(2), 15, np.zeros(2))

        np.testing.assert_array_equal(witness(), [True, False, False])
        right["upper"].pop("v")
        self.assertIsNone(witness())
        right["upper"]["v"] = [24, 9]
        right["body"] = {"a": [5, 18], "b": [25, 18], "c": [15, 25]}
        self.assertIsNone(witness())

    def test_unseeded_review_requires_an_observed_onset_and_contiguous_exposures(self):
        from pad_track_contact import PadTrackReferences

        refs = PadTrackReferences.__new__(PadTrackReferences)
        w = dict(
            boundary="coarse",
            cubeGeometrySource="rgb-sticker-tracks",
            turnOnset={"frames": None},
            strokeEvidence=dict(withLeadAndCurl=dict(candidate=None, alternatives=[])),
        )
        refs.review_pad(w, None, None)
        self.assertEqual(w["padTrackAudit"]["status"], "missing-turn-onset")
        w.update(
            turnOnset={"frames": [5, 6]},
            maxGapMs=50,
            frames=[dict(frame=i, ptsMs=40 * i) for i in range(5, 8)],
            preFrames=[dict(frame=i, ptsMs=40 * i) for i in (2, 4)],
        )
        refs.review_pad(w, None, None)
        self.assertEqual(w["padTrackAudit"]["status"], "incomplete-contact-window")

    def test_adjacent_stickers_predict_the_local_patch_independently(self):
        from pad_track_contact import adjacent_sticker_motion

        corners = np.float32([[21, 20], [22, 26], [22, 32], [34, 20], [35, 26], [35, 32]])
        paths = [
            (corners - [3, 0], corners - [2, 0]),
            (corners - [2, 0], corners),
            (corners, corners + [3, 0]),
        ]
        body = np.float32([[1, 0, 0], [0, 1, 0]])
        scene = (16, corners, None, np.ones(6, bool), None, [body] * 3, paths)
        faces = [
            (True, np.float32([[x, 16], [x + 9, 16], [x + 9, 36], [x, 36]]), None, None) for x in (17, 30)
        ]
        fits = {f: {} for f in range(5)}
        frames = list(fits)
        local = np.float32([[26, 24], [26, 25], [26, 26], [26, 27], [26, 28], [26, 29]])
        images = [np.full((52, 60, 3), (30, 190, 40), np.uint8)] * 5
        keep = np.ones(len(local), bool)
        with (
            patch(
                "review_layer.delayed_layer_start",
                return_value=({}, scene, (2, 9, faces), body),
            ),
            patch("review_layer.track", return_value=(local, keep)),
        ):

            def check(positions):
                result = adjacent_sticker_motion(images, fits, frames, positions, np.ones(2), keep)
                return result is not None and result[0].any()

            self.assertTrue(check([local, local + [1, 0], local + [3, 0]]))
            self.assertFalse(check([local] * 3))
            self.assertFalse(check([local, local - [1, 0], local - [3, 0]]))
            faces.pop()
            self.assertFalse(check([local, local + [1, 0], local + [3, 0]]))

    def test_role_swap_needs_independent_views_before_and_during_contact(self):
        from pad_track_contact import PadTrackReferences

        bank = PadTrackReferences.__new__(PadTrackReferences)
        bank.pad_images = np.zeros((6, 3, 8, 8, 3), np.uint8)
        bank.pad_regions = np.ones((6, 3, 8, 8), np.uint8)
        bank.pad_regions[1::2] = 0
        views = [dict(reference=i, rival=i + 1, camera=str(i)) for i in (0, 2, 4)]
        coords = [[1, 1], [1, 2], [2, 2]]
        track = dict(intervals=[dict(start=coords, end=coords)])
        audit = dict(approach=dict(start=coords))
        with patch("pad_track_contact.area_mask", side_effect=lambda ref, region, *args: (region, None)):

            def confirmed():
                return bank.contact_identity(views, [None] * 5, None, audit, track)["confirmed"]

            self.assertTrue(confirmed())
            bank.pad_regions[1] = 1
            bank.pad_regions[0] = 0
            self.assertFalse(confirmed())
            bank.pad_regions[:] = 1
            self.assertFalse(confirmed())
            bank.pad_regions[1::2] = 0
            bank.pad_regions[:, 1] = 0
            self.assertFalse(confirmed())


@unittest.skipUnless(find_spec("cv2"), "requires optical flow")
class VisiblePadRegistrationTests(unittest.TestCase):
    def test_attached_pad_texture_requires_motion_in_skin_relative_to_the_body(self):
        import cv2
        from pad_registration import native_pad_texture

        background = np.full((160, 240, 3), 42, np.uint8)
        patch = np.int16([166, 122, 104]) + np.random.default_rng(13).integers(-16, 17, (24, 24, 1))
        first = background.copy()
        first[65:89, 99:123] = patch
        other = background.copy()
        other[67:91, 102:126] = patch
        start = np.float32([[x, y] for x in (54, 55, 56) for y in (37, 38, 39)])
        shift = np.float32([3, 2])
        end = start + shift / 2
        body = np.zeros(2)
        proof = native_pad_texture(first, other, start, end, body)
        self.assertIsNotNone(proof)
        self.assertGreaterEqual(min(proof[k]["movingSamples"] for k in ("forward", "backward")), 5)
        self.assertIsNone(native_pad_texture(first, other, start, end, shift))
        self.assertIsNone(native_pad_texture(first, other, start, start - shift / 2, body))
        sticker_only = first.copy()
        cv2.rectangle(sticker_only, (125, 60), (145, 95), (240, 30, 30), -1)
        self.assertIsNone(native_pad_texture(first, sticker_only, start, end, body))

    def test_seated_track_must_remain_visible_and_match_both_reference_phases(self):
        from pad_registration import seated_pad_path

        shape = (160, 240)
        pads = [np.full((*shape, 3), 110, np.uint8) for _ in range(6)]
        counts = [np.full(shape, 2, np.uint16) for _ in range(3)]
        start = np.float32([[x, y] for x in range(10, 13) for y in range(10, 13)])
        skin = [np.ones(shape, bool) for _ in pads]
        def visible(a, b, xy):
            return xy.copy(), np.ones(len(xy), bool)
        with patch("review_layer.track", side_effect=visible):
            self.assertIsNotNone(seated_pad_path(pads, counts, start, skin))
            skin[1][:] = False
            self.assertIsNone(seated_pad_path(pads, counts, start, skin))
            skin[1][:] = True
            counts[2][:] = 1
            self.assertIsNone(seated_pad_path(pads, counts, start, skin))

    def test_skin_track_requires_motion_at_both_ends_and_across_the_segment(self):
        from neighbor_joint_tracks import grid
        from pad_registration import follows_distal_segment

        xy = grid(np.zeros((60, 80, 3), np.uint8))
        dip = np.float32([[20, 30], [23, 30]])
        pad = dip + [12, 0]
        visible = np.ones(xy.shape[:2], bool)
        path = [xy, xy + [1, 0], xy + [2, 0], xy + np.float32([3, 0])]
        direction = np.float32([1, 0])
        body = np.zeros(2, np.float32)
        self.assertTrue(follows_distal_segment(dip, pad, path, visible, body, direction))
        self.assertFalse(follows_distal_segment(dip, pad, path, visible, direction * 3, direction))
        visible[:, 24:29] = False
        self.assertFalse(follows_distal_segment(dip, pad, path, visible, body, direction))

    def test_patch_shift_tracks_texture_and_rejects_an_out_of_frame_search(self):
        from pad_registration import translation_cost, best_shift

        first = np.random.default_rng(14).integers(0, 255, (50, 54, 3), dtype=np.uint8)
        second = np.roll(first, (2, -3), axis=(0, 1))
        skin = np.ones(first.shape[:2], bool)
        region = np.zeros_like(skin)
        region[20:30, 22:32] = True
        cost = translation_cost(first, second, region, skin, 32, .75)
        np.testing.assert_allclose(best_shift(cost), [-3, 2], atol=.1)
        region[:5, :5] = True
        self.assertIsNone(translation_cost(first, second, region, skin, 32, .75))


@unittest.skipUnless(find_spec("cv2"), "requires optical flow")
class JointContactGapTests(unittest.TestCase):
    def test_pre_turn_track_needs_both_moving_materials_and_separated_fingers(self):
        from pathlib import Path
        from joint_contact_gap import review_joint_gap
        from synthetic_fingers import DIGITS

        noise = np.random.default_rng(42).integers(-24, 25, (20, 35, 1))
        pad = (noise + [166, 123, 105]).astype(np.uint8)
        tile = (noise[:15, :15] + [223, 45, 48]).astype(np.uint8)
        for condition, expected in (("moving", "R2"), ("static-pad", None),
                                    ("static-sticker", None), ("neighbor-overlap", None)):
            with self.subTest(condition=condition):
                frames, images = [], {}
                for i, offset in enumerate((0, 0, 4, 6)):
                    px = 0 if condition == "static-pad" else offset
                    tx = 0 if condition == "static-sticker" else offset
                    rgb = np.full((80, 120, 3), 39, np.uint8)
                    rgb[30:50, 19+px:54+px] = pad
                    rgb[32:47, 54+tx:69+tx] = tile
                    images[i] = rgb
                    pose = {}
                    for d, (x, y) in zip(DIGITS, [(12, 15), (90, 16), (51, 40), (96, 66)]):
                        pose[d] = [None, None, None, [x, y]]
                        if d != "R2":
                            rgb[y-5:y+6, x-5:x+6] = pad[:11, :11]
                    pose["R2"] = [None, None, [32+px, 40], None if i == 2 else [51+px, 40]]
                    if condition == "neighbor-overlap":
                        pose["R3"][3] = [51+px, 40]
                    ring = [[54+tx, 32], [68+tx, 32], [68+tx, 46], [54+tx, 46]]
                    frames.append(dict(frame=i, ptsMs=i*33, pitch=20, handPose=pose,
                                       tipSupport={d: "references" if pose[d][-1] else "unknown" for d in DIGITS},
                                       upper={"tile": [61+tx,39]}, upperContours={"tile": [ring]},
                                       body={"a":[20,60],"b":[40,65],"c":[70,58]}))
                vote = dict(candidate=None, evidence="unknown", alternatives=[])
                window = dict(turnOnset={"frames":[1,2]}, stroke=1, boundary="coarse", maxGapMs=50,
                              cubeGeometrySource="rgb-sticker-tracks", preFrames=frames[:2], frames=frames[2:],
                              strokeEvidence={"withLeadAndCurl":vote})
                with patch("joint_contact_gap.load_rgb", side_effect=lambda path: images[int(path.stem)]):
                    review_joint_gap(window, Path("."))
                self.assertEqual(vote["candidate"], expected, window["jointContactGapAudit"])

    def test_wide_review_validates_source_crop_and_requires_same_finger_after_reflection(self):
        import hashlib
        import json
        from pathlib import Path
        from wide_hand_review import review_wide_hands

        raw = np.zeros((20, 30, 3), np.uint8)
        part = raw[3:13, 5:19]
        rows = [dict(frame=f, pitch=10, sourceRgbHash=hashlib.sha256(raw).hexdigest()) for f in range(4)]
        window = dict(id="sample/6", rgbView="6", turnOnset=dict(frames=[1, 2]), preFrames=rows[:2], frames=rows[2:],
                      jointContactGapAudit={"frames": [1, 2]}, handCrop=dict(sourceView="444", sourceSize=[30,20],
                      xywh=[5,3,14,10]), strokeEvidence=dict(withLeadAndCurl=dict(candidate=None)))
        hands = {"L2": [[.4, .4]]*4}
        observations = {f"{i:03}": {k: hands for k in ("original","reflected")} for i in range(4)}
        def accept(trial, folder):
            row = trial["frames"][0]
            self.assertEqual(row["handPose"]["L2"][-1], [7, 5])
            digit = next(winners)
            trial["jointContactGapAudit"] = {"candidates": {digit: {"padCenters": [[7, 5], [8, 5]]}}}
            trial["strokeEvidence"]["withLeadAndCurl"].update(candidate=digit, alternatives=[{"sticker":"a"}])

        def load(path):
            return raw if path.parent.name == "444" else part

        with patch("wide_hand_review.load_rgb", side_effect=load), patch("wide_hand_review.subprocess.run",
                   return_value=Mock(stdout=json.dumps(observations))) as detector, patch("wide_hand_review.review_joint_gap", side_effect=accept):
            rows[0]["sourceRgbHash"] = "wrong-exposure"
            with self.assertRaisesRegex(ValueError, "does not match"):
                review_wide_hands(window, Path("6"), Path("."))
            detector.assert_not_called()
            rows[0]["sourceRgbHash"] = hashlib.sha256(raw).hexdigest()
            for pair in (("L2", "R2"), ("L2", "L2")):
                winners = iter(pair)
                review_wide_hands(window, Path("6"), Path("."))
                self.assertEqual(window["strokeEvidence"]["withLeadAndCurl"]["candidate"],
                                 "L2" if pair[0] == pair[1] else None)
