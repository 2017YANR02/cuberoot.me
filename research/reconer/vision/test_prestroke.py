import unittest
from importlib.util import find_spec
from copy import deepcopy
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np

from prestroke import ALL_DIGITS, analyze_window, apply_contact_context, decision, linked_joints, pair_votes, visible_tip_contacts, refine_tracked_tips
from synthetic_fingers import SIZE


class PrestrokeTests(unittest.TestCase):
    @staticmethod
    def row(frame):
        return dict(frame=frame, ptsMs=40*frame, pitch=10, upper={"u": [10+frame, 10]},
                    body={"x": [3, 3], "y": [4, 4]})

    @staticmethod
    def pose(f):
        pose = {d: [None]*4 for d in ALL_DIGITS}
        pose["R2"] = [[6+f, 10], [8+f, 10], [9+f, 10], [10+f, 10]]
        return pose

    @unittest.skipUnless(find_spec("cv2"), "requires the vision registration extra")
    def test_context_preserves_primary_winner_and_competing_fingers(self):
        for evidence, candidate in [("visible-pair", "R2"), ("ambiguous", None)]:
            primary = {"candidate": candidate, "evidence": evidence, "alternatives": [{"finger": "R2"}]}
            window = {"strokeEvidence": {"withLeadAndCurl": primary}}
            with patch("contact_context.context_decision") as supplement:
                apply_contact_context(window, Path("."), None)
            supplement.assert_not_called()
            self.assertIs(window["strokeEvidence"]["withLeadAndCurl"], primary)

    @unittest.skipUnless(find_spec("cv2"), "requires the vision registration extra")
    def test_pad_motion_through_missing_tip_needs_deformation_and_same_sticker(self):
        from contact_context import interval_votes
        import cv2
        near = np.array([True]*3+[False]*3)
        p = np.array([[10., 10.], [10., 11.], [10., 12.], [14., 10.], [14., 11.], [14., 12.]])
        path = []
        for i in range(2):
            row = self.row(i)
            row["handPose"] = self.pose(i)
            row["tipContactStickers"] = {"R2": ["u"] if i == 0 else []}
            row["tipSupport"] = {"R2": "references" if i == 0 else "unknown"}
            row["upper"]["u"] = [10+2*i, 11]
            if i:
                row["handPose"]["R2"][3] = None
            x = 10+2*i
            contour = np.array([[x, 10], [x, 15], [x+2, 15]], np.float32)
            path.append(dict(row=row, contours={"u": [contour]}, scale=np.ones(2), links={"R2": [False]*4}))
        def run(delta):
            track = [p, p+delta], [np.array([10., 11.]), np.array([12., 11.])], near, ~near
            with patch("contact_context.track_samples", return_value=track):
                return interval_votes(path, "R2", (), ["u"], 1, 1, {}, SimpleNamespace(cv=cv2))
        deltas = np.array([[2., 0]]*3+[[1., 0]]*3)
        vote = run(deltas)[0]
        self.assertEqual(vote["missingTipFrames"], [1])
        self.assertEqual(vote["evidence"], "inferred-pad-motion")
        self.assertGreater(vote["padShortening"], 0)
        self.assertEqual(run([2., 0]), [])
        path[1]["contours"].clear()
        self.assertEqual(run(deltas), [])

    @unittest.skipUnless(find_spec("cv2"), "requires the vision registration extra")
    def test_frame_gap_drops_surface_tracks_and_second_stroke_cannot_claim_prior_motion(self):
        from contact_context import context_decision, interval_votes
        import cv2
        a, b = self.row(3), self.row(4)
        shots = [dict(row=r) for r in (a, b)]
        with patch("contact_context.track_samples", return_value=([], [], [], [])):
            self.assertFalse(interval_votes(shots, "R2", (), ["u"], 4, 2, {}, None))
        b["frame"] = 6
        for r in (a, b):
            r.update(handPose=self.pose(1), tipSupport={d: "unknown" for d in ("L2", "L3", "R2", "R3")},
                     tipContactStickers={})
        window = dict(frames=[b], preFrames=[a], maxGapMs=50, stroke=2)
        reg = SimpleNamespace(cv=cv2)
        with patch("contact_context.image", return_value=(np.zeros((80, 120, 3), np.uint8), np.array(SIZE))):
            result = context_decision(window, Path("."), reg)
        self.assertIsNone(result["candidate"])

    def test_lead_supplies_onset_evidence_without_moving_the_boundary(self):
        class Model:
            def predict(_, path, **kwargs):
                return sum(self.pose(int(path.stem)).values(), [])
        reg = SimpleNamespace(fields=lambda *_: (None, None), transfer=lambda p, *_: p+[1, 0], cv=None)
        def run(stroke, gap=50):
            w = dict(stroke=stroke, maxGapMs=gap, preFrames=[self.row(1)], frames=[self.row(2)])
            with patch("prestroke.image", return_value=(np.zeros((80, 120, 3)), np.array(SIZE))):
                analyze_window(w, Path("."), Model(), reg)
            self.assertEqual(w["frames"][0]["frame"], 2)
            return w["strokeEvidence"]
        a = run(1)
        self.assertIsNone(a["strokeOnly"]["candidate"])
        self.assertEqual(a["withLead"]["candidate"], "R2")
        self.assertIsNone(run(2)["withLead"]["candidate"])
        self.assertIsNone(run(1, 30)["withLead"]["candidate"])

    def test_inferred_curl_requires_tracked_peer_and_measured_contact(self):
        a, b = self.row(1), self.row(2)
        old, new = self.pose(1), self.pose(2)
        old["R3"] = [[1, 0], [4, 0], [7, 0], None]
        new["R3"] = [[1, 0], [4, 0], [4, 3], None]
        new["R2"][3] = None
        links = {d: [p is not None and q is not None for p, q in zip(old[d], new[d])] for d in ALL_DIGITS}
        def votes(contact):
            return pair_votes(dict(row=a, pose=old), dict(row=b, pose=new), links, {"R2": 1},
                              contact, 50, SimpleNamespace(cv=None))
        v = votes({"R2": (a, old["R2"][3])})
        self.assertEqual(decision(v, True)["evidence"], "inferred-release")
        self.assertIsNone(decision(v, False)["candidate"])
        self.assertIsNone(new["R2"][3])
        self.assertEqual(votes({}), [])
        links["R3"] = [False]*4
        self.assertEqual(votes({"R2": (a, old["R2"][3])}), [])

    @unittest.skipUnless(find_spec("cv2"), "requires the vision registration extra")
    def test_contact_requires_tip_surface_and_visible_sticker_edge(self):
        from joint_crops import cv2
        from tip_references import tip_features
        row = dict(pitch=10, upper={"a": [15, 18], "b": [10, 10]},
                   upperContours={"a": [[[10, 10], [25, 10], [25, 25], [10, 25]]]})
        image = np.full((40, 40, 3), [177, 133, 111], np.uint8)
        pose = self.pose(0)
        pose["R2"][3] = [10, 16]
        self.assertEqual(visible_tip_contacts(row, pose, tip_features(image)[:, :, 0], cv2)["R2"], ["a"])
        pose["R2"][3] = [16, 16]
        self.assertEqual(visible_tip_contacts(row, pose, tip_features(image)[:, :, 0], cv2)["R2"], [])
        pose["R2"][3] = [10, 16]
        image[:] = [0, 30, 220]
        self.assertEqual(visible_tip_contacts(row, pose, tip_features(image)[:, :, 0], cv2)["R2"], [])
        pose["R2"][3] = None
        self.assertEqual(visible_tip_contacts(row, pose, tip_features(image)[:, :, 0], cv2)["R2"], [])

    def test_contact_must_be_supported_on_both_ends_of_direct_link(self):
        a, b = self.row(1), self.row(2)
        old, new = self.pose(1), self.pose(2)
        links = {d: [x is not None for x in joints] for d, joints in old.items()}
        a["tipSupport"] = b["tipSupport"] = {"R2": "references"}
        a["tipContactStickers"] = {"R2": ["u"]}
        b["tipContactStickers"] = {"R2": []}
        def votes():
            return pair_votes(dict(row=a, pose=old), dict(row=b, pose=new, verifyContacts=True),
                              links, {"R2": 1}, {"R2": (a, old["R2"][3])}, 50, SimpleNamespace(cv=None))
        self.assertEqual(votes(), [])
        b["tipContactStickers"]["R2"].append("u")
        self.assertEqual(decision(votes(), True)["candidate"], "R2")
        a["tipContactStickers"]["R2"] = ["other"]
        self.assertEqual(votes(), [])

    def test_cross_hand_overlapping_tips_cannot_seed_direct_contact(self):
        pose = self.pose(1)
        pose["L2"] = deepcopy(pose["R2"])
        frame = dict(pose=pose, image=(None, np.array(SIZE)), verifyContacts=True)
        links = linked_joints(frame, frame, (None, None), SimpleNamespace(transfer=lambda p, *_: p))
        self.assertFalse(links["R2"][3])
        self.assertFalse(links["L2"][3])
        self.assertTrue(links["R2"][2])

    @unittest.skipUnless(find_spec("cv2"), "requires the vision registration extra")
    def test_temporal_tip_recovery_needs_current_visible_surface_and_cannot_chain(self):
        import cv2
        reg = SimpleNamespace(cv=cv2, transfer=lambda p, *_: p)
        rgb = np.zeros((80, 120, 3), np.uint8)
        mask = np.ones((80, 120), np.float32)
        old_pose = self.pose(1)
        xy = np.array(old_pose["R2"][3])*1.5
        proposals = {"R2": [(.025, xy, 1, "a"), (.03, xy+20, 0, "b")]}
        prev = dict(row={"tipSupport": {"R2": "references"}}, pose=old_pose, image=(rgb, np.array(SIZE)))
        def run(candidates, skin):
            pose = self.pose(2)
            pose["R2"][3] = None
            row = {"tipSupport": {"R2": "unknown"}, "handVisibility": {"R2": ["unknown"]*4}}
            current = dict(row=row, pose=pose, image=(rgb, np.array(SIZE)))
            refine_tracked_tips(prev, current, candidates, (None, None), reg, skin)
            return current
        recovered = run(proposals, mask)
        self.assertEqual(recovered["pose"]["R2"][3], old_pose["R2"][3])
        self.assertEqual(recovered["row"]["tipSupport"]["R2"], "reference-and-flow")
        self.assertIsNone(run(proposals, mask*0)["pose"]["R2"][3])
        hidden = {"R2": [*proposals["R2"], (.01, xy, 0, "b")]}
        self.assertIsNone(run(hidden, mask)["pose"]["R2"][3])
        prev = recovered
        self.assertIsNone(run(proposals, mask)["pose"]["R2"][3])

    def test_overlap_breaks_identity_and_tied_candidates_are_retained(self):
        p = self.pose(1)
        p["R3"] = deepcopy(p["R2"])
        a = dict(pose=p, image=(None, np.array(SIZE)))
        links = linked_joints(a, a, (None, None), SimpleNamespace(transfer=lambda p, *_: p))
        self.assertFalse(any(links["R2"]))
        votes = [dict(finger=d, evidence="visible-pair", cost=0.1, contrast=0) for d in ("R2", "R3")]
        r = decision(votes, True)
        self.assertEqual(r["evidence"], "ambiguous")
        self.assertEqual(len(r["alternatives"]), 2)
