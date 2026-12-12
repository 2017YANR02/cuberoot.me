import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from importlib.util import find_spec
from unittest.mock import patch

import numpy as np


@unittest.skipUnless(find_spec("cv2"), "requires the vision registration extra")
class SurfaceTests(unittest.TestCase):
    def test_reviewed_timing_is_complete_contiguous_and_blind_to_driver(self):
        from sticker_onset import reference_intervals
        window = dict(id="a", boundary="coarse", preFrames=[], maxGapMs=50,
                      frames=[dict(frame=i, ptsMs=40*i) for i in range(4)])
        row = dict(id="a", frames=[1, 3])
        self.assertEqual(reference_intervals([window], [row]), {"a": [1, 3]})
        for invalid in ([], [row, row], [dict(row, driver="L2")], [dict(row, id="other")],
                        [dict(row, frames=[0, 4])], [dict(row, frames=[True, 2])]):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                reference_intervals([window], invalid)
        window["frames"][2]["ptsMs"] += 70
        with self.assertRaises(ValueError):
            reference_intervals([window], [row])

    def test_corner_motion_compensates_rigid_roll_and_translation(self):
        import cv2
        from layer_flow import layer_speed
        def grid(shift):
            image = np.full((160, 240, 3), 48, np.uint8)
            colors = [(200, 37, 14), (26, 43, 230), (13, 193, 30), (230, 227, 23)]
            for y in range(3):
                for x in range(4):
                    left, top = 98+10*x+(shift if y == 0 else 0), 60+10*y
                    cv2.rectangle(image, (left, top), (left+7, top+7), colors[(x+y)%4], -1)
            return cv2.GaussianBlur(image, (3, 3), .7)
        still = grid(0)
        matrix = cv2.getRotationMatrix2D((120, 75), 3, 1)
        matrix[:, 2] += [3, -2]
        self.assertLess(layer_speed(still, cv2.warpAffine(still, matrix, (240, 160))), .045)
        self.assertGreater(layer_speed(still, grid(3)), .15)
        self.assertIsNone(layer_speed(np.zeros_like(still), still))

    def test_corner_onset_cannot_bridge_a_source_size_change(self):
        from sticker_onset import corner_onset
        rows = [dict(frame=i, ptsMs=40*i) for i in range(5)]
        images = [(None, (240, 160))]*3 + [(None, (480, 320))]*2
        with patch("sticker_onset.read_sticker_rgb", side_effect=images), \
                patch("layer_flow.layer_speed", side_effect=[0., .08, .2]):
            onset, speeds = corner_onset(rows, None, 0, 80, [False]*4)
        self.assertIsNone(onset)
        self.assertEqual(speeds, [0., .08, None, .2])

    def test_preserves_primary_winner_and_ambiguity(self):
        from prestroke import apply_surface_evidence
        for reason, finger in [("visible-pair", "L2"), ("ambiguous", None)]:
            existing = dict(candidate=finger, evidence=reason, alternatives=[])
            window = dict(strokeEvidence=dict(withLeadAndCurl=existing))
            with patch("finger_surfaces.surface_decision") as supplement:
                apply_surface_evidence(window, None, None, None)
            supplement.assert_not_called()
            self.assertIs(existing, window["strokeEvidence"]["withLeadAndCurl"])

    def test_pad_agreement_needs_the_same_samples_at_both_exposures(self):
        from finger_surfaces import shared_pad_interval
        xy = np.array([[10, y] for y in range(10, 18)])
        interval = dict(frames=[7, 8], start=xy.tolist(), end=(xy+1).tolist())
        chain = dict(sticker="a", sampleSize=[32, 24], intervals=[interval])
        pad = dict(sticker="a", frames=[6, 8], padSamples=[(xy-1).tolist(), xy.tolist(), (xy+1).tolist()])
        self.assertEqual(shared_pad_interval(chain, chain, pad)["matchedPadSamples"], 8)
        self.assertIsNone(shared_pad_interval(chain, dict(chain, sticker="b"), pad))
        pad["padSamples"][-1] = (xy+5).tolist()
        self.assertIsNone(shared_pad_interval(chain, chain, pad))
        pad["padSamples"] = [np.tile(q[0], (8, 1)).tolist() for q in [xy-1, xy, xy+1]]
        self.assertIsNone(shared_pad_interval(chain, chain, pad))

    def test_relabeling_inferred_pad_requires_earlier_surface_and_shared_pixels(self):
        from prestroke import review_inferred_pad_identity
        for digit, inferred in [("R3", "R2"), ("L2", "L3")]:
            pad = dict(finger=inferred, sticker="s", missingTipFrames=[23], nearSamples=6, frames=[23,24],
                       padSamples=[[[10,20]]*6, [[10,21]]*6])
            existing = dict(evidence="inferred-pad-motion", alternatives=[pad])
            def vote(start, rival_start):
                return dict(candidate=digit, evidence="registered-finger-surface",
                            alternatives=[dict(finger=digit, sticker="s", frames=[start,24])],
                            audit=dict(firstMatchedFrame={digit:start, inferred:rival_start}, matchedPairs=4))
            for start, rival, shared, accepted in [(22,25,5,True), (23,25,5,False),
                                                   (22,24,5,False), (22,25,3,False)]:
                with self.subTest(digit=digit, start=start, rival=rival, shared=shared):
                    with patch("finger_surfaces.surface_decision", return_value=vote(start,rival)), \
                            patch("finger_surfaces.shared_pad_interval", return_value=dict(matchedPadSamples=shared)):
                        result = review_inferred_pad_identity(dict(turnOnset=dict(frames=[21,22])), None,
                                                              None, None, vote(22,25), existing)
                    self.assertEqual(result is not None, accepted)
                    if accepted:
                        self.assertEqual(result["candidate"], digit)
                        self.assertEqual(result["alternatives"][-1], pad)
                        self.assertIsNone(result["alternatives"][0]["contactSticker"])

    def test_intact_color_track_must_contain_fragment_and_exclude_other_stickers(self):
        from finger_surfaces import contains_fragment, covers_other_sticker
        ring = np.array([[10,10], [19,10], [19,19], [10,19]])
        part = np.array([[10,10], [15,10], [15,19], [10,19]])
        self.assertTrue(contains_fragment(ring, [part]))
        self.assertFalse(contains_fragment(ring, [part+8]))
        self.assertFalse(contains_fragment(ring*2-10, [part]))
        row = dict(upper={"s":[13,13]}, body={"other":[23,15]})
        self.assertFalse(covers_other_sticker(row, dict(ring=ring), "s"))
        row["body"]["other"] = [17,15]
        self.assertTrue(covers_other_sticker(row, dict(ring=ring), "s"))

    def test_fragment_recovery_requires_two_tip_observations_and_missing_onset_tile(self):
        from finger_surfaces import fragment_candidates
        from synthetic_fingers import DIGITS
        rows = [dict(frame=f, upper={}, tipContactStickers={d:[] for d in DIGITS},
                     tipSupport={d:"unknown" for d in DIGITS}) for f in range(19,25)]
        for i,support in [(3,"references"),(4,"reference-and-flow")]:
            rows[i]["tipSupport"]["R3"] = support
            rows[i]["tipContactStickers"]["R3"] = ["s"]
        self.assertEqual(list(fragment_candidates(rows,[19,20])), [(3,"R3","s")])
        rows[0]["upper"]["s"] = [10,10]
        self.assertFalse(list(fragment_candidates(rows,[19,20])))
        rows[0]["upper"].clear()
        rows[4]["tipSupport"]["R3"] = "unknown"
        self.assertFalse(list(fragment_candidates(rows,[19,20])))

    def test_fragment_vote_needs_later_witness_and_no_early_competitor(self):
        from finger_surfaces import fragment_chain
        pts = np.array([[12,y] for y in range(10,18)])
        ring = np.array([[10,10],[18,10],[18,18],[10,18]])
        shots = [dict(row=dict(frame=f,pitch=10), scale=np.ones(2), parts=np.zeros((32,32),np.uint8))
                 for f in range(19,25)]
        tracks = [{"track":dict(ring=ring, xy=np.array([14.,14.]))} for _ in shots]
        def vote(f, finger="R3"):
            return dict(finger=finger, sticker="s", frames=[f,f+1], start=pts, end=pts, strength=.12,
                        travel=.15, error=.01)
        def review(confirmed, rival):
            original = [[], [vote(20, "L2")] if rival else [], [], [], [vote(23)]]
            witness = dict(frames=[23,24], sticker="s") if confirmed else None
            with patch("finger_surfaces.pair_surfaces", side_effect=[[], [vote(20)], [vote(21)]]), \
                    patch("finger_surfaces.confirm_onset_patch", return_value=witness):
                return fragment_chain(shots, original, tracks, "track", 3, "R3", "s", [19,20])
        self.assertEqual(review(True, False)["frames"], [20,22])
        self.assertIsNone(review(False, False))
        self.assertIsNone(review(True, True))

    def test_observed_pad_can_resolve_only_an_inferred_rival(self):
        from prestroke import apply_surface_evidence
        for finger, rival in [("R2", "L2"), ("L3", "R3")]:
            for rival_kind, rival_start, lead, expected in [
                    ("inferred-pad-motion", 6, 6, finger), ("tracked-pad-contact", 6, 6, None),
                    ("inferred-pad-motion", 5, 6, None), ("inferred-pad-motion", 6, None, None)]:
                with self.subTest(finger=finger, rival_kind=rival_kind, rival_start=rival_start, lead=lead):
                    pad = dict(finger=finger, evidence="tracked-pad-contact", frames=[7, 8], sticker="a",
                               padSamples=[[[10, 10]], [[11, 11]]])
                    inferred = dict(finger=rival, evidence=rival_kind, frames=[rival_start, 7])
                    existing = dict(candidate=None, evidence="ambiguous", alternatives=[pad, inferred])
                    w = dict(boundary="coarse", cubeGeometrySource="rgb-sticker-tracks",
                             turnOnset=dict(frames=[5, 6]), strokeEvidence=dict(withLeadAndCurl=existing))
                    def surface():
                        chain = dict(finger=finger, frames=[7, 11])
                        if lead is not None:
                            chain["measuredOnset"] = dict(frames=[lead, lead+1])
                        return dict(candidate=finger, evidence="registered-finger-surface", alternatives=[chain],
                                    audit=dict(firstMatchedFrame={finger: 6, rival: 6}))
                    with patch("finger_surfaces.surface_decision", side_effect=[surface(), surface()]), \
                            patch("finger_surfaces.shared_pad_interval", return_value=dict(frames=[7, 8])):
                        apply_surface_evidence(w, None, None, object(), object())
                    decision = w["strokeEvidence"]["withLeadAndCurl"]
                    self.assertEqual(decision["candidate"], expected)
                    if expected:
                        self.assertEqual(decision["evidence"], "corroborated-pad-surface")
                        self.assertIsNone(decision["alternatives"][0]["contactSticker"])
                        self.assertIn(inferred, decision["alternatives"])
                    else:
                        self.assertEqual(decision, existing)

    def test_confirmation_assigns_distinct_registered_pixels_at_both_ends(self):
        from finger_surfaces import matching_witness_samples
        start = np.array([[7.1, 6.], [7.3, 6.]], dtype=np.float32)
        reference = np.array([[7, 6], [8, 6]])
        witness = dict(start=reference, end=reference + [1, 0])
        np.testing.assert_array_equal(matching_witness_samples(start, start+[1, 0], witness, (16, 16)), [0, 1])
        # Two converging tracks cannot count the same observation twice.
        witness["end"][1] += [0, 4]
        np.testing.assert_array_equal(matching_witness_samples(start, start+[1, 0], witness, (16, 16)), [0])

    def test_subpixel_onset_tracks_the_same_connected_samples(self):
        from finger_surfaces import onset_trajectory, seated_onset_trajectory, select_onset_trajectory
        yy, xx = np.mgrid[12:15, 12:15]
        patch = np.column_stack((xx.ravel(), yy.ravel()))
        anchor = dict(frames=[21, 22], finger="R3", sticker="s",
                      start=patch, end=patch + [2, 0])
        def shot(frame, shift, center):
            field = np.zeros((40, 48, 2), np.float32)
            field[:, :, 0] = shift
            return dict(row=dict(frame=frame, upper={"s": [center, 12]}, pitch=12,
                                 body={"a": [10, 10], "b": [30, 10]}),
                        scale=np.ones(2), parts=np.full((40, 48), 4, np.uint8),
                        edges={"s": np.full((40, 48), .12, np.float32)},
                        rgb=np.full((40, 48, 3), 100, np.uint8), fields=(field, -field))
        shots = [shot(20, 0, 10), shot(21, .3, 10.5), shot(22, 2, 12.5)]
        path = onset_trajectory(shots, anchor, 1)
        self.assertEqual([v["frames"] for v in path], [[20,21],[21,22]])
        np.testing.assert_array_equal(path[0]["end"], path[1]["start"])
        self.assertGreaterEqual(len(path[0]["start"]), 5)
        previous = shot(19, 0, 10)
        for frame in [previous, *shots]:
            frame["raw"] = frame["parts"].copy()
        chain = seated_onset_trajectory(previous, shots, anchor, {"start": patch})
        self.assertEqual(chain["seat"]["frames"], [19, 20])
        self.assertEqual(chain["intervals"][0]["end"], chain["intervals"][1]["start"])
        self.assertIsNone(seated_onset_trajectory(previous, shots, anchor, {"start": patch + 16}))
        hidden = dict(previous, raw=np.zeros_like(previous["raw"]))
        self.assertIsNone(seated_onset_trajectory(hidden, shots, anchor, {"start": patch}))
        confirmation_shot = shot(23, 2, 14.5)
        yy, xx = np.mgrid[10:17, 12:19]
        witness_pixels = np.column_stack((xx.ravel(), yy.ravel()))
        witness = dict(frames=[22, 23], finger="R3", sticker="neighbor",
                       start=witness_pixels, end=witness_pixels+[2, 0])
        segments = [(shots[0], shots[1], []), (shots[1], shots[2], [anchor]),
                    (shots[2], confirmation_shot, [witness])]
        first = select_onset_trajectory(segments, {"R3":21, "R2":24}, [20,21])
        self.assertEqual(first["finger"], "R3")
        self.assertIsNone(first["contactSticker"])
        self.assertEqual(first["confirmation"]["frames"], [22, 23])
        self.assertEqual(first["confirmation"]["sticker"], "neighbor")
        self.assertIsNone(select_onset_trajectory(segments[:2], {}, [20,21]))
        for wrong in (dict(witness, end=witness["end"]+8), dict(witness, finger="L2")):
            segments[-1] = shots[2], confirmation_shot, [wrong]
            self.assertIsNone(select_onset_trajectory(segments, {}, [20,21]))
        segments[-1] = shots[2], confirmation_shot, [witness]
        self.assertIsNone(select_onset_trajectory(segments, {"L2":20}, [20,21]))
        for change in [dict(fields=None), dict(edges={}), dict(parts=np.zeros_like(shots[1]["parts"])),
                       dict(fields=shots[1]["fields"][::-1]), dict(row=dict(shots[1]["row"], frame=23))]:
            self.assertIsNone(onset_trajectory([shots[0],dict(shots[1], **change),shots[2]], anchor, 1))
        self.assertIsNone(onset_trajectory(shots, dict(anchor, end=anchor["end"]+15), 1))

    def test_pad_span_checks_the_same_tissue_across_both_measurements(self):
        from finger_surfaces import corroborated_pad_span
        yy, xx = np.mgrid[10:13, 10:14]
        xy = np.column_stack((xx.ravel(), yy.ravel()))
        shape = (32, 40)
        raw = np.full(shape, 4, np.uint8)

        def shot(frame, displacement, position):
            field = np.zeros((*shape, 2), np.float32)
            field[:, :, 0] = displacement
            return dict(row=dict(frame=frame, upper={"s": [position, 10]}, pitch=10,
                                 body={"a": [1, 1], "b": [5, 5]}), scale=np.ones(2),
                        rgb=np.full((*shape, 3), 100, np.uint8), raw=raw,
                        edges={"s": np.full(shape, .12, np.float32)}, fields=(field, -field))

        prev = shot(4, 0, 10)
        a, b, c = shot(5, 0, 10), shot(6, .4, 10.4), shot(7, 2, 12.4)
        direct = dict(start=xy, end=xy+[.4, 0])
        span = dict(finger="R3", sticker="s", start=xy, end=xy+[2.4, 0], frames=[5, 7])
        later = dict(span, end=xy+[2, 0], frames=[6, 7])
        result = corroborated_pad_span(prev, (a, b, c), span, later, direct)
        self.assertEqual(result["frames"], [5, 7])
        np.testing.assert_allclose(result["intervals"][0]["end"], result["intervals"][1]["start"], atol=.001)
        for wrong in (dict(later, finger="L3"), dict(later, sticker="other"),
                      dict(later, end=xy+[8, 0]), dict(later, frames=[7, 8])):
            self.assertIsNone(corroborated_pad_span(prev, (a, b, c), span, wrong, direct))
        for last in (dict(c, raw=np.zeros_like(raw)), dict(c, fields=None)):
            self.assertIsNone(corroborated_pad_span(prev, (a, b, last), span, later, direct))
        self.assertIsNone(corroborated_pad_span(prev, (a, b, c), dict(span, end=xy), later, direct))

    def test_approach_requires_a_seated_edge_and_motion_before_loading(self):
        from finger_surfaces import approaching_pad
        y, x = np.mgrid[:80, :120]
        edge = (20-x).astype(np.float32)/10
        rgb = ((x % 8 * 4 + y % 3).astype(np.uint8)[:, :, None]
               + np.array([144, 102, 85], np.uint8))
        yy, xx = np.mgrid[12:16, 16:18]
        points = np.column_stack((xx.ravel(), yy.ravel()))
        def shot(frame, camera_x, dx):
            field = np.zeros((80, 120, 2), np.float32)
            field[:, :, 0] = dx
            return dict(row=dict(frame=frame, pitch=10, upper={"s": [camera_x, 10]},
                                 body={"a": [5, 4], "b": [8, 9]}),
                        raw=np.full((80, 120), 4, np.uint8), rgb=rgb, scale=np.ones(2),
                        edges={"s": edge}, fields=(field, -field))
        lead, prev, a = shot(3, 20, 0), shot(4, 20, 1), shot(5, 20, 0)
        b, c = shot(6, 21, 1), shot(7, 23, 2)
        span = dict(start=points, end=points+[3, 0], frames=[5, 7], finger="R3", sticker="s")
        later = dict(span, start=points+[1, 0], frames=[6, 7])
        direct = dict(start=points, end=points+[1, 0])
        def check(old, current, flow, pictures):
            return approaching_pad(old, (prev, current, b, c), direct, span, later, flow, pictures)
        pictures = (rgb, np.roll(rgb, 1, axis=1))
        result = check(lead, a, prev["fields"], pictures)
        self.assertEqual(result["seat"]["sharedMotionSamples"], 8)
        self.assertIsNone(check(lead, a, a["fields"], pictures))
        self.assertIsNone(check(lead, a, prev["fields"], (rgb, rgb)))
        self.assertIsNone(check(lead, dict(a, edges={"s": np.maximum(edge, .34)}), prev["fields"], pictures))
        self.assertIsNone(check(shot(3, 15, 0), a, prev["fields"], pictures))

    def test_slow_neighbor_keeps_the_same_visible_tissue_and_sticker(self):
        from finger_surfaces import follow_contact
        points = np.array([[40, y] for y in range(32, 40)])
        def shot(frame, shift):
            field = np.zeros((80, 120, 2), np.float32)
            field[:, :, 0] = shift
            return dict(row=dict(frame=frame, pitch=20, upper={"tile": [45 + shift, 35]},
                                 body={"a": [30, 40], "b": [60, 40]}),
                        scale=np.ones(2), parts=np.full((80, 120), 3, np.uint8),
                        rgb=np.full((80, 120, 3), 90, np.uint8),
                        edges={"tile": np.full((80, 120), .08)},
                        fields=(field, -field))
        a, b = shot(5, 0), shot(6, 1)
        anchor = dict(finger="R2", sticker="tile", frames=[6, 7], start=points+np.array([1, 0]))
        linked = follow_contact(anchor, a, b, backward=True)
        self.assertEqual(linked["frames"], [5, 6])
        np.testing.assert_array_equal(linked["start"], points)
        np.testing.assert_array_equal(linked["end"], anchor["start"])
        earlier = dict(finger="R2", sticker="tile", frames=[4, 5], end=points)
        self.assertIsNotNone(follow_contact(earlier, a, b, backward=False))
        # A sticker-sized displacement alone cannot join a static or occluded hand.
        for change in [dict(parts=np.zeros_like(b["parts"])), dict(edges={}), dict(fields=None),
                       dict(fields=(a["fields"][0], a["fields"][1])),
                       dict(fields=b["fields"][::-1]), dict(row=dict(b["row"], frame=7))]:
            self.assertIsNone(follow_contact(earlier, a, dict(b, **change), backward=False))
        sparse = dict(earlier, end=np.repeat(points[:2], 6, axis=0))
        self.assertIsNone(follow_contact(sparse, a, b, backward=False))

    def test_late_or_competing_finger_cannot_supply_a_traced_onset(self):
        from finger_surfaces import surface_decision
        pts = np.array([[40, i] for i in range(30, 40)])
        def vote(frame, digit):
            return dict(frames=[frame, frame+1], finger=digit, sticker="u", start=pts,
                        end=pts, error=.02, travel=.15, strength=.12)
        def decide(anchor_frame, rival):
            shots = [dict(row=dict(frame=i), fields=i != 0) for i in range(7)]
            votes = [[vote(i, "R2")] if i == anchor_frame else [] for i in range(6)]
            if rival is not None:
                votes[rival].append(vote(rival, "L2"))
            def trace(anchor, a, b, *, backward):
                if anchor["finger"] == "R2" and backward:
                    return vote(a["row"]["frame"], "R2")
            w = dict(turnOnset=dict(frames=[1, 2]), boundary="coarse", cubeGeometrySource="rgb-sticker-tracks")
            with patch("finger_surfaces.surface_frames", return_value=shots), \
                    patch("finger_surfaces.pair_surfaces", side_effect=votes), \
                    patch("finger_surfaces.follow_contact", side_effect=trace):
                return surface_decision(w, None, None, None)
        result = decide(2, None)
        self.assertEqual(result["evidence"], "tracked-onset-surface")
        self.assertEqual(result["alternatives"][0]["stickerRole"], "co-moving-reference")
        self.assertIsNone(result["alternatives"][0]["contactSticker"])
        self.assertEqual(result["alternatives"][0]["trackedInterval"], [1, 2])
        self.assertEqual(result["alternatives"][0]["anchorInterval"], [2, 3])
        self.assertIsNone(decide(2, 1)["candidate"])
        self.assertIsNone(decide(5, None)["candidate"])

    def test_temporal_fill_requires_two_agreeing_observations(self):
        from finger_surfaces import stabilize
        y, x = np.mgrid[:80, :120]
        grid = np.stack((x, y), axis=2).astype(np.float32)
        rgb = np.full((80, 120, 3), [177, 133, 111], np.uint8)
        fields = [np.zeros_like(grid)]*2
        def shot(label):
            return dict(rgb=rgb, raw=np.full(rgb.shape[:2], label, np.uint8), fields=fields)
        shots = [shot(2), shot(0), shot(2)]
        self.assertEqual(stabilize(shots, 1, grid)[40, 60], 2)
        self.assertFalse(shots[1]["raw"].any())
        shots[-1] = shot(1)
        self.assertFalse(stabilize(shots, 1, grid).any())

    def test_edge_color_fill_needs_unanimous_registered_neighbors(self):
        from finger_surfaces import stabilize
        y, x = np.mgrid[:20, :24]
        grid = np.stack((x, y), axis=2).astype(np.float32)
        rgb = np.zeros((20, 24, 3), np.uint8)
        fields = (np.zeros_like(grid), np.zeros_like(grid))
        def shot(label):
            return dict(rgb=rgb, raw=np.full(rgb.shape[:2], label, np.uint8), fields=fields)
        def colors(_, *, preserve_edges=False):
            return np.full(rgb.shape, float(preserve_edges), np.float32)
        with patch("finger_surfaces.tip_features", side_effect=colors):
            shots = [shot(3), shot(0), shot(3), shot(0)]
            self.assertFalse(stabilize(shots, 1, grid).any())
            self.assertTrue((stabilize(shots, 1, grid, preserve_edges=True) == 3).all())
            shots[-1] = shot(2)
            self.assertFalse(stabilize(shots, 1, grid, preserve_edges=True).any())
            shots[0] = shots[-1] = shot(0)
            self.assertFalse(stabilize(shots, 1, grid, preserve_edges=True).any())

    def test_edge_onset_requires_continuity_and_original_pixel_witness(self):
        from finger_surfaces import recover_edge_onset
        points = np.array([[20, y] for y in range(24, 30)])
        def vote(frame, finger="L2", offset=0):
            return dict(finger=finger, sticker="tile", start=points+offset, end=points+offset,
                        frames=[frame, frame+1], error=.03, travel=.12, strength=.09)
        def review(original, *, rivals=False, gap=False, shift=False):
            shots = [dict(row=dict(frame=f), fields=None if gap and f == 3 else True,
                          scale=np.ones(2), parts=np.zeros((80, 120), np.uint8)) for f in range(5)]
            segments = [(a, b, original if i == 3 else []) for i,(a,b) in enumerate(zip(shots, shots[1:]))]
            votes = [[], [vote(1)], [vote(2, offset=8 if shift else 0)], [vote(3)]]
            if rivals:
                votes[1].append(vote(1, "R2"))
            with patch("finger_surfaces.observed_surfaces", side_effect=shots), \
                    patch("finger_surfaces.pair_surfaces", side_effect=votes):
                return recover_edge_onset(segments, [0,1], [vote(6)], None)
        result = review([vote(3)])
        self.assertEqual(result["frames"], [1,4])
        self.assertIsNone(result["contactSticker"])
        self.assertEqual(result["confirmation"]["frames"], [3,4])
        for result in (review([]), review([vote(3, offset=8)]), review([vote(3)], gap=True),
                       review([vote(3)], rivals=True), review([vote(3)], shift=True)):
            self.assertIsNone(result)

    def test_consecutive_material_pixels_same_sticker_and_rival(self):
        from finger_surfaces import surface_decision
        pixels = np.array([[30, y] for y in range(30, 37)])
        def vote(frame, finger="L3", sticker="u", offset=0):
            p = pixels + offset
            return dict(frames=[frame, frame+1], start=p, end=p, error=.02,
                        sticker=sticker, finger=finger, travel=.13, strength=.12)
        def decide(*intervals):
            shots = [dict(fields=None)] + [dict(fields=True) for _ in intervals]
            with patch("finger_surfaces.surface_frames", return_value=shots), \
                    patch("finger_surfaces.pair_surfaces", side_effect=intervals):
                return surface_decision(None, None, None, None)
        for intervals in [([vote(1)],), ([vote(1)], [vote(3)]),
                          ([vote(1)], [vote(2, sticker="v")]), ([vote(1)], [vote(2, offset=12)])]:
            self.assertIsNone(decide(*intervals)["candidate"])
        winner = decide([vote(1)], [vote(2)])
        self.assertEqual(winner["candidate"], "L3")
        self.assertEqual(winner["alternatives"][0]["frames"], [1, 3])
        rivals = [[vote(i), vote(i, "R2")] for i in (1, 2)]
        self.assertEqual(decide(*rivals)["evidence"], "ambiguous")

    def test_calibration_counts_physical_cameras_and_reads_only_selected_frames(self):
        from finger_surfaces import attach_surfaces
        from PIL import Image
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            args = SimpleNamespace(base_model=root/"base.npz", paired=root,
                                   windows=root/"windows.json", model=root/"v5.npz")
            np.savez(args.base_model, version=4, groups=["old"], views=["10"], fingerprints=["original"])
            windows = []
            for view in ("1", "2", "3"):
                d = root/view
                d.mkdir()
                (d/"labels.json").write_text(json.dumps([dict(frame=3), dict(frame=7)]))
                Image.new("RGB", (120, 80), (12, 34, 56)).save(d/"007.png")
                masks = np.stack([np.full((80, 120), x, np.uint8) for x in (113, 102)])
                np.savez(d/"frontmost.npz", mask=masks)
                windows.append(dict(id=f"take/{view}", cameraGroup="one", group="new",
                                    boundary="synthetic", frames=[dict(frame=7)]))
            args.windows.write_text(json.dumps(windows))
            with self.assertRaisesRegex(ValueError, "three camera"):
                attach_surfaces(args)
            self.assertFalse(args.model.exists())
            for i, w in enumerate(windows):
                w["cameraGroup"] = str(i)
            args.windows.write_text(json.dumps(windows))
            attach_surfaces(args)
            with np.load(args.model, allow_pickle=False) as trained:
                self.assertEqual(int(trained["version"]), 5)
                self.assertEqual(len(trained["surface_images"]), 3)
                self.assertTrue((trained["surface_parts"] == 1).all())
                self.assertEqual(set(trained["groups"]), {"old", "new"})
                self.assertIn("original", trained["fingerprints"])

            # A second calibration keeps both sets of references and their provenance.
            extra = root/"v6.npz"
            args.base_model, args.model = args.model, extra
            attach_surfaces(args)
            with np.load(extra, allow_pickle=False) as augmented:
                self.assertEqual(int(augmented["version"]), 6)
                np.testing.assert_array_equal(augmented["surface_parts"], augmented["extra_surface_parts"])
                self.assertEqual(augmented["extra_surface_views"].tolist(), ["0", "1", "2"])

            args.base_model, args.model = extra, root/"v7.npz"
            attach_surfaces(args)
            with np.load(args.model, allow_pickle=False) as dorsal, np.load(extra) as previous:
                self.assertEqual(int(dorsal["version"]), 7)
                for key in previous.files:
                    if key != "version":
                        np.testing.assert_array_equal(dorsal[key], previous[key])
                self.assertEqual(dorsal["dorsal_surface_orders"].tolist(), [-1]*3)
                self.assertEqual(dorsal["dorsal_surface_layouts"].shape, (3, 280))

            args.base_model, args.model = args.model, root/"v8.npz"
            with self.assertRaisesRegex(ValueError, "distal tissue"):
                attach_surfaces(args)
            for w in windows:
                ref = root/w["id"].split("/")[-1]/"frontmost.npz"
                with np.load(ref) as src:
                    masks = src["mask"]
                distal = np.zeros_like(masks)
                distal[:, :40] = 102
                distal[:, 40:] = 112  # Hidden by the left finger in this view.
                np.savez(ref, mask=masks, distal=distal)
            attach_surfaces(args)
            with np.load(args.model) as pad:
                self.assertEqual(int(pad["version"]), 8)
                self.assertTrue((pad["pad_surface_parts"][:, :40] == 1).all())
                self.assertFalse(pad["pad_surface_parts"][:, 40:].any())
                self.assertEqual(pad["pad_surface_directions"].shape, (3, 2))

            args.base_model, args.model = args.model, root/"v9.npz"
            attach_surfaces(args)
            with np.load(args.model) as oblique, np.load(args.base_model) as pad:
                self.assertEqual(int(oblique["version"]), 9)
                for key in pad.files:
                    if key != "version":
                        np.testing.assert_array_equal(oblique[key], pad[key])
                np.testing.assert_array_equal(oblique["oblique_surface_parts"], pad["pad_surface_parts"])

    def test_native_tissue_motion_distinguishes_motion_from_body_fixed_support(self):
        from finger_surfaces import native_tissue_motion
        y, x = np.mgrid[:80, :120]
        pattern = (x % 8 * 4 + y % 3).astype(np.uint8)
        rgb = pattern[:, :, None] + np.array([144, 102, 85], np.uint8)
        start = np.array([[x, y] for x in (31, 32, 33) for y in (21, 22, 23)])
        end = start + [2, 0]
        moved = np.roll(rgb, 2, axis=1)
        self.assertIsNotNone(native_tissue_motion(rgb, moved, [0, 0], start, end))
        self.assertIsNone(native_tissue_motion(rgb, moved, [2, 0], start, end))
        self.assertIsNone(native_tissue_motion(rgb, rgb, [0, 0], start, end))
        self.assertIsNone(native_tissue_motion(rgb, moved, [0, 0], start[:4], end[:4]))

    def test_preload_witness_requires_still_sticker_and_observed_tissue(self):
        from finger_surfaces import seated_before_push
        shape = (8, 10)
        rgb = np.zeros((*shape, 3), np.uint8)
        flow = np.zeros((*shape, 2), np.float32)
        raw = np.ones(shape, np.uint8)
        row = dict(frame=4, body={1: [2, 3], 2: [4, 3]}, upper={3: [3, 5]}, pitch=8)
        a = dict(row=row, raw=raw, rgb=rgb, edges={3: np.full(shape, .23, np.float32)})
        b = dict(a, row=dict(row, frame=5), fields=(flow, flow))
        vote = dict(sticker=3, finger="L2", start=np.array([[3, 3], [4, 3], [3, 4], [4, 4], [5, 4]]))
        self.assertEqual(seated_before_push(a, b, vote)[1]["samples"], 5)
        self.assertIsNone(seated_before_push(dict(a, raw=raw*0), b, vote))
        self.assertIsNone(seated_before_push(a, dict(b, row=dict(row, upper={3: [5, 5]})), vote))

    def test_pad_load_preserves_calls_and_does_not_bridge_missing_exposures(self):
        from prestroke import review_pad_load
        for digit, evidence in (("L2", "seated-pad-motion"), (None, "ambiguous"), (None, "unknown")):
            result = dict(candidate=digit, evidence=evidence)
            win = dict(strokeEvidence=dict(withLeadAndCurl=result), boundary="coarse", turnOnset=dict(frames=[4, 5]),
                       cubeGeometrySource="rgb-sticker-tracks", preFrames=[dict(frame=2)], frames=[dict(frame=4), dict(frame=5)])
            with patch("finger_surfaces.surface_frames", side_effect=AssertionError("missing exposure")):
                review_pad_load(win, None, None, None)
            self.assertIs(win["strokeEvidence"]["withLeadAndCurl"], result)
            self.assertEqual("padLoadAudit" in win, evidence == "unknown")

    def test_dorsal_layout_requires_independent_cameras_agreeing_on_both_hands(self):
        from finger_surfaces import SurfaceReferences, hand_layout
        rgb = np.zeros((80, 120, 3), np.uint8)
        model = SurfaceReferences.__new__(SurfaceReferences)
        model.layouts = np.zeros((7, 280), np.float32)
        model.camera_rows = [np.array(v) for v in ([0, 1, 2], [3], [4], [5], [6])]
        model.orders = np.array([0, 0, 0, 0, 0, 1, 1])
        self.assertFalse(model.compatible_layout(rgb).any())
        model.orders[5] = 0
        np.testing.assert_array_equal(model.compatible_layout(rgb), model.orders == 0)
        mask = np.zeros((80, 120), np.uint8)
        mask[:20] = 102
        self.assertEqual(hand_layout(mask)[1], -1)
        mask[-20:] = 112
        self.assertEqual(hand_layout(mask)[1], 0)
        self.assertEqual(hand_layout(mask[::-1])[1], 1)

    def test_direct_identity_requires_two_raw_observations_of_contiguous_tissue(self):
        from finger_surfaces import direct_identity_patches
        shape = (10, 12)
        rgb = np.zeros((*shape, 3), np.uint8)
        flow = np.zeros((*shape, 2), np.float32)
        flow[:, :, 0] = 1
        raw = np.zeros(shape, np.uint8)
        raw[2:4, 3:6] = 3
        a = dict(row=dict(frame=8), rgb=rgb, raw=raw)
        b = dict(row=dict(frame=9), rgb=rgb, raw=np.roll(raw, 1, axis=1), fields=(flow, -flow))
        patch = direct_identity_patches(a, b)["R2"]
        np.testing.assert_array_equal(np.array(patch["end"])-patch["start"], [[1, 0]]*6)
        for changed in (dict(raw=raw*0), dict(raw=(b["raw"] > 0).astype(np.uint8)),
                        dict(row=dict(frame=10)), dict(fields=None), dict(fields=(flow, flow)),
                        dict(rgb=rgb+40)):
            self.assertFalse(direct_identity_patches(a, {**b, **changed}))
        raw[3, 4:] = 0
        self.assertFalse(direct_identity_patches(a, b))

    def test_dorsal_vote_requires_same_onset_pixels_and_respects_existing_decisions(self):
        from copy import deepcopy
        from prestroke import review_dorsal_surfaces
        xy = [[2, 2], [2, 3], [3, 2], [3, 3], [4, 2]]
        onset = [8, 9]
        interval = dict(frames=onset, start=xy, end=xy)
        trial = dict(candidate="L2", evidence="onset-surface-contact", alternatives=[
            dict(frames=[8, 10], intervals=[interval])], audit=dict(onsetPairs=[
                dict(frames=onset, directPatches={"L2": interval})]))
        def run(old, evidence, pixels=xy, rival=None):
            window = dict(boundary="coarse", cubeGeometrySource="rgb-sticker-tracks",
                          turnOnset=dict(frames=onset), fingerSurfaceAudit=dict(firstMatchedFrame=rival or {}),
                          strokeEvidence=dict(withLeadAndCurl=dict(candidate=old, evidence=evidence)))
            probe = deepcopy(trial)
            probe["audit"]["onsetPairs"][0]["directPatches"] = {"L2": dict(start=pixels)}
            with patch("finger_surfaces.surface_decision", return_value=probe) as predict:
                review_dorsal_surfaces(window, None, None, None)
                return window["strokeEvidence"]["withLeadAndCurl"], predict.called
        self.assertEqual(run("R3", "visible-pair")[1], False)
        self.assertEqual(run(None, "ambiguous")[1], False)
        self.assertIsNone(run(None, "unknown", pixels=[[24, 20]]*5)[0]["candidate"])
        self.assertIsNone(run(None, "unknown", rival={"R2": 9})[0]["candidate"])
        self.assertEqual(run(None, "unknown")[0]["candidate"], "L2")

    def test_local_evidence_requires_three_agreeing_cameras(self):
        from finger_surfaces import SurfaceReferences
        model = SurfaceReferences.__new__(SurfaceReferences)
        rgb = np.zeros((2, 3, 3), np.uint8)
        field = np.ones(rgb.shape[:2], np.float32)
        distances = np.array([0., .10, .12])
        def result(errors, pools, local_support):
            model.verify_local_support = local_support
            def align(rgb, i, registration):
                return field*.1, field*errors[i], field*errors[i], field.astype(np.uint8)
            with patch.object(model, "neighbors", return_value=pools), patch.object(model, "alignment", side_effect=align):
                return model.transfer_labels(rgb, None, 0, distances, True, {})
        self.assertFalse(result([8, 8, 8], [[0],[1],[2]], False).any())
        self.assertTrue((result([8, 8, 8], [[0],[1],[2]], True) == 1).all())
        self.assertFalse(result([8, 8, 32], [[0],[1],[2]], True).any())
        self.assertFalse(result([8, 8, 8], [[0],[1,2]], True).any())

    def test_supplemental_views_respect_earlier_competitor_and_existing_calls(self):
        from prestroke import apply_surface_evidence
        def decision(digit=None, starts=None):
            return dict(candidate=digit, evidence="registered-finger-surface" if digit else "unknown",
                        alternatives=[dict(frames=[4, 6], finger=digit)] if digit else [],
                        audit=dict(firstMatchedFrame=starts or {}, matchedPairs=2))
        for first, starts, expected, calls in [(None, {}, "R3", 2), (None, {"L2": 4}, None, 2),
                                               ("R2", {}, "R2", 1)]:
            w = dict(boundary="coarse", turnOnset=dict(frames=[4, 5]), cubeGeometrySource="rgb-sticker-tracks",
                     strokeEvidence=dict(withLeadAndCurl=dict(candidate=None, evidence="unknown", alternatives=[])))
            with patch("finger_surfaces.surface_decision", side_effect=[decision(first, starts), decision("R3")]) as infer:
                apply_surface_evidence(w, None, None, object(), object())
            choice = w["strokeEvidence"]["withLeadAndCurl"]
            self.assertEqual(choice["candidate"], expected)
            self.assertEqual(infer.call_count, calls)
            if expected == "R3":
                item = choice["alternatives"][0]
                self.assertEqual(item["surfaceCalibration"], "supplemental")
                self.assertIsNone(item["contactSticker"])

    def test_measured_lead_must_share_tissue_and_have_no_persistent_rival(self):
        from finger_surfaces import onset_witness
        points = np.array([[30, y] for y in range(30, 38)])
        def vote(frame, finger, sticker, offset=0):
            return dict(finger=finger, frames=[frame, frame+1], sticker=sticker,
                        start=points+offset, end=points+offset, error=0., strength=.12)
        chain = [vote(f, "R2", "tile-b") for f in (7, 8, 9)]
        lead = vote(6, "R2", "tile-a")
        def witness(anchor, rivals=()):
            votes = [anchor, *chain, *rivals]
            segments = [(None, None, [v for v in votes if v["frames"][0] == f]) for f in range(6, 10)]
            return onset_witness(chain, segments, [5, 6])
        self.assertEqual(witness(lead)["sticker"], "tile-a")
        self.assertIsNone(witness(vote(6, "R2", "tile-a", 10)))
        self.assertIsNone(witness(vote(6, "L2", "tile-a")))
        self.assertIsNone(witness(lead, [vote(6, "L2", "tile-c"), vote(7, "L2", "tile-c")]))
        self.assertIsNone(onset_witness(chain[:1], [(None, None, [lead])], [5, 6]))

    def test_single_anchor_cross_hand_review_is_symmetric_and_preserves_conflict(self):
        from prestroke import apply_surface_evidence
        for first, other in [("L2", "R2"), ("R3", "L3")]:
            for lead, rival, expected in [(6, 6, other), (None, 6, None), (7, 6, None), (6, 5, None)]:
                with self.subTest(first=first, lead=lead, rival=rival):
                    primary = dict(candidate=first, evidence="tracked-onset-surface",
                                   alternatives=[dict(finger=first, frames=[5, 7], anchorInterval=[6, 7])],
                                   audit=dict(matchedPairs=1, firstMatchedFrame={first: 6}))
                    item = dict(finger=other, frames=[7, 11])
                    if lead is not None:
                        item["measuredOnset"] = dict(frames=[lead, lead+1])
                    trial = dict(candidate=other, evidence="registered-finger-surface", alternatives=[item],
                                 audit=dict(firstMatchedFrame={other: 6, first: rival}, matchedPairs=7))
                    w = dict(boundary="coarse", turnOnset=dict(frames=[5, 6]), cubeGeometrySource="rgb-sticker-tracks",
                             strokeEvidence=dict(withLeadAndCurl=dict(candidate=None, evidence="unknown", alternatives=[])))
                    with patch("finger_surfaces.surface_decision", side_effect=[primary, trial]):
                        apply_surface_evidence(w, None, None, object(), object())
                    choice = w["strokeEvidence"]["withLeadAndCurl"]
                    self.assertEqual(choice["candidate"], expected)
                    self.assertEqual([a["finger"] for a in choice["alternatives"]], [other, first])
                    self.assertEqual(choice["evidence"], "ambiguous" if expected is None else "registered-finger-surface")
                    self.assertIsNone(choice["alternatives"][0]["contactSticker"])

    def test_photometric_bridge_requires_same_tissue_and_consistent_sticker_travel(self):
        from finger_surfaces import bridge_interval
        pixels = np.array([[30,y] for y in range(30,38)])
        first = dict(frames=[0,1], end=pixels, sticker="tile")
        last = dict(frames=[2,3], start=pixels+[2,0])
        rgb = np.full((80,120,3), 150, np.uint8)
        forward = np.zeros((80,120,2),np.float32)
        forward[:,:,0] = 2
        middle = dict(row=dict(frame=1,upper={"tile":[30,30]},pitch=12),
                      rgb=rgb, scale=np.ones(2), edges={"tile":None})
        after = dict(row=dict(frame=2,upper={"tile":[32,30]}), rgb=rgb, edges={"tile":None},
                     fields=(forward,-forward))
        self.assertTrue(bridge_interval(first,last,middle,after))
        self.assertFalse(bridge_interval(first,dict(last,start=pixels+[9,0]),middle,after))
        self.assertFalse(bridge_interval(first,last,middle,dict(after,fields=None)))
        self.assertFalse(bridge_interval(first,last,middle,dict(after,rgb=np.zeros_like(rgb))))
        self.assertFalse(bridge_interval(first,last,middle,dict(after,row=dict(frame=2,upper={"tile":[26,30]}))))

    def test_later_competitor_does_not_displace_persistent_onset_contact(self):
        from finger_surfaces import surface_decision
        pts = np.array([[30,y] for y in range(30,38)])
        def vote(f, digit, strength):
            return dict(frames=[f,f+1],finger=digit,sticker="s",start=pts,end=pts,
                        error=.02,travel=.14,strength=strength)
        def decide(votes):
            shots = [dict(fields=None)] + [dict(fields=True) for _ in votes]
            with patch("finger_surfaces.surface_frames",return_value=shots), \
                    patch("finger_surfaces.bridge_interval",return_value=False), \
                    patch("finger_surfaces.pair_surfaces",side_effect=votes):
                return surface_decision(dict(turnOnset=dict(frames=[3,4]),boundary="coarse"),None,None,None)
        votes = [[vote(3,"R3",.09)],[vote(4,"R3",.09)],[],[vote(6,"R2",.14)]]
        self.assertEqual(decide(votes)["candidate"],"R3")
        votes[1].append(vote(4,"R2",.14))
        self.assertIsNone(decide(votes)["candidate"])

    def test_onset_needs_quiet_observation_and_respects_recording_gaps(self):
        from sticker_onset import find_onset
        rows = [dict(frame=i,ptsMs=i*40) for i in range(7)]
        self.assertEqual(find_onset(rows,[0.,0.,.06,.20,.12,.15],0,80),[2,3])
        self.assertEqual(find_onset(rows,[0.,0.,.06,None,.2,.15],0,80),[2,3])
        self.assertIsNone(find_onset(rows,[.15]*6,0,80))
        for row in rows[4:]:
            row["ptsMs"] += 200
        self.assertIsNone(find_onset(rows,[0.,0.,.06,None,.2,.15],0,80))

    def test_high_angle_moving_layer_can_dominate_lower_half(self):
        from sticker_onset import find_onset, measure
        centers = [(40, 11), (25, 68), (59, 70), (25, 18), (50, 23), (62, 28),
                   (14, 35), (42, 42), (55, 48), (30, 51), (48, 56), (62, 62)]
        frames = []
        for travel in (0, 0, 0, 1, 4, 8, 12, 16, 20):
            frame = {}
            for index, (x, y) in enumerate(centers):
                point = np.array([x + (travel if index >= 3 else 0), y], dtype=float)
                frame[str(index)] = dict(xy=point, size=10, ring=point+[[-4,-4],[4,-4],[4,4],[-4,4]])
            frames.append(frame)
        rows = [dict(frame=i+1, ptsMs=40*i) for i in range(len(frames))]
        with patch("sticker_onset.track_clip", return_value=frames):
            geometry, speeds = measure(rows, None, 80)
        self.assertEqual(find_onset(rows, speeds, 1, 80), [3, 4])
        self.assertTrue({"1", "2"} <= geometry[4]["body"].keys())
        self.assertFalse({"0", "1", "2"} & geometry[4]["upper"].keys())

    def test_whole_cube_translation_does_not_create_an_onset(self):
        from sticker_onset import supplied_onset
        rows = [dict(frame=f,ptsMs=40*f,pitch=20,upper={"a":[f,2],"b":[8+f,2]},
                     body={"c":[f,18],"d":[8+f,18]}) for f in range(8)]
        window = dict(preFrames=[],frames=rows,maxGapMs=80)
        supplied_onset(window)
        self.assertIsNone(window["turnOnset"]["frames"])

    def test_rgb_window_tracks_stickers_without_any_frame_annotations(self):
        from sticker_onset import estimate_window
        from PIL import Image, ImageDraw
        with TemporaryDirectory() as tmp:
            directory = Path(tmp)
            rows = []
            for i, dx in enumerate([0,0,0,1,4,7,10,13]):
                im = Image.new("RGB",(240,160),(45,45,45))
                draw = ImageDraw.Draw(im)
                for row in range(4):
                    for col in range(4):
                        x = 79+17*col+(dx if row<2 else 0)
                        y = 40+17*row
                        draw.rectangle((x,y,x+12,y+12), fill="white" if row<2 else "blue")
                im.save(directory/f"{i:03}.png")
                rows.append(dict(frame=i,ptsMs=40*i,upper={"untrusted":[-2,-2]}))
            window = dict(preFrames=[],frames=rows,maxGapMs=70,stroke=1,boundary="coarse")
            self.assertEqual(estimate_window(window,directory,replace_geometry=True),[2,3])
            self.assertTrue(all("untrusted" not in r["upper"] for r in rows))
            self.assertGreaterEqual(len(rows[4]["upper"]),2)
            self.assertGreaterEqual(len(rows[4]["body"]),2)

    def test_continuous_handoff_uses_only_an_explicit_stroke_boundary(self):
        from sticker_onset import estimate_window
        rows = [dict(frame=i,ptsMs=40*i) for i in range(5)]
        for boundary in ("synthetic","coarse"):
            window=dict(stroke=2,preFrames=rows[:2],frames=rows[2:],maxGapMs=80,boundary=boundary)
            with patch("sticker_onset.measure",return_value=([],[.20,.23,None,.24])):
                estimate_window(window,None)
            if boundary == "coarse":
                self.assertIsNone(window["turnOnset"]["frames"])
            else:
                self.assertEqual(window["turnOnset"]["frames"],[1,2])
                self.assertEqual(window["turnOnset"]["source"],"provided-handoff-with-rgb-motion")

    def test_thin_bridges_do_not_merge_adjacent_stickers(self):
        from sticker_onset import sticker_contours
        import cv2
        mask = np.zeros((160, 240), np.uint8)
        mask[5:22, 3:18] = 1
        mask[5:22, 20:35] = 1
        mask[12, 18:20] = 1
        rings = list(sticker_contours(mask, np.ones((3, 3), np.uint8)))
        self.assertEqual(len(rings), 2)
        self.assertEqual(sorted(cv2.boundingRect(r)[:2] for r in rings), [(3, 5), (20, 5)])

    def test_reappearing_sticker_requires_observation_and_contiguous_time(self):
        from sticker_onset import track_clip
        from PIL import Image, ImageDraw
        with TemporaryDirectory() as tmp:
            directory = Path(tmp)
            for frame in range(4):
                im = Image.new("RGB", (240, 160), (40, 40, 40))
                draw = ImageDraw.Draw(im)
                for y in range(3):
                    for x in range(4):
                        if (y,x) == (1,1) and frame in (1,2):
                            continue
                        left, top = 80+18*x, 45+18*y
                        draw.rectangle((left,top,left+12,top+12),fill="blue" if y==1 else "white")
                im.save(directory/f"{frame:03}.png")
            def target_id(frame):
                return next((key for key,p in frame.items() if np.linalg.norm(p["xy"]-[104,69])<3),None)
            rows=[dict(frame=f,ptsMs=40*f) for f in range(4)]
            # Two hidden images exceed the recovery window.
            ids=[target_id(frame) for frame in track_clip(rows,directory,70)]
            self.assertIsNotNone(ids[0])
            self.assertIsNotNone(ids[-1])
            self.assertEqual(ids[1:3],[None,None])
            self.assertNotEqual(ids[0],ids[-1])
            (directory/"002.png").write_bytes((directory/"003.png").read_bytes())
            ids=[target_id(frame) for frame in track_clip(rows[:3],directory,70)]
            self.assertEqual(ids,[ids[0],None,ids[0]])
            rows[2]["ptsMs"]+=100
            ids=[target_id(frame) for frame in track_clip(rows[:3],directory,70)]
            self.assertNotEqual(ids[0],ids[-1])

    def test_repeated_presentations_do_not_imply_rest_between_exposures(self):
        from sticker_onset import camera_onset
        rows = [dict(frame=i,ptsMs=33*i) for i in range(9)]
        repeats = [False, True]*4
        self.assertIsNone(camera_onset(rows,[.2,0]*4,0,85,repeats))
        speeds = [.2,0,.03,0,.16,0,.23,0]
        self.assertEqual(camera_onset(rows,speeds,0,85,repeats),[4,5])
        rows[6]["ptsMs"] += 130
        self.assertIsNone(camera_onset(rows,speeds,0,85,repeats))

    def test_occlusion_recovery_rejects_two_indistinguishable_neighbors(self):
        from sticker_onset import associate
        ring = np.array([[30,30],[40,30],[40,40],[30,40]], np.int32)
        def patch_at(dx):
            return dict(area=100, color=1, xy=np.array([35.+dx,35.]), ring=ring+[dx,0])
        old = dict(patch_at(0), id="prior")
        current = [patch_at(-1),patch_at(1)]
        def stationary_flow(a,b,points,unused,**kwargs):
            return points.copy(), np.ones((len(points),1),np.uint8), None
        with patch("cv2.calcOpticalFlowPyrLK",side_effect=stationary_flow):
            associate([old],current,None,None,after_occlusion=True)
        self.assertTrue(all("id" not in p for p in current))

    def test_rigid_rotation_of_the_whole_sticker_grid_does_not_create_layer_motion(self):
        from sticker_onset import measure
        frames = []
        for angle in [0,0,0,.12,.26,.40]:
            cs, sn = np.cos(angle),np.sin(angle)
            rotation = np.array([[cs,-sn],[sn,cs]])
            frame = {}
            for row in range(4):
                for col in range(3):
                    center = rotation @ np.array([14*col-14,14*row-21]) + [90,70]
                    ring = center + np.array([[-4,-4],[4,-4],[4,4],[-4,4]])
                    frame[str(3*row+col)] = dict(xy=center,ring=ring,size=8.)
            frames.append(frame)
        with patch("sticker_onset.track_clip",return_value=frames):
            geometry,speeds=measure([],None,80)
        self.assertTrue(all(not r["upper"] for r in geometry))
        self.assertTrue(all(v is None for v in speeds))

    def test_bright_skin_highlight_needs_skin_on_both_sides_of_its_boundary(self):
        from sticker_onset import skin_coloured_highlight
        ring = np.int32([[[10,10]],[[20,10]],[[20,20]],[[10,20]]])
        skin = np.full((30,30), .8, np.float32)
        self.assertTrue(skin_coloured_highlight(ring,skin))
        skin[10:21,10:21] = .1
        self.assertFalse(skin_coloured_highlight(ring,skin))
        skin[:] = .1
        skin[10:21,10:21] = .8
        self.assertFalse(skin_coloured_highlight(ring,skin))

    def test_registered_finger_is_not_its_own_sticker(self):
        from finger_surfaces import observed_surfaces
        distances = np.ones((20,20))
        distances[4:12,4:12] = -1
        parts = np.zeros(distances.shape,np.uint8)
        parts[4:12,4:12] = 3
        frame = dict(edges={"candidate":distances})
        with patch("finger_surfaces.stabilize",return_value=parts):
            self.assertFalse(observed_surfaces([frame],0,None,True)["edges"])
            self.assertIn("candidate",observed_surfaces([frame],0,None,False)["edges"])
            parts[4:11,4:12] = 0
            self.assertIn("candidate",observed_surfaces([frame],0,None,True)["edges"])
