import unittest
from importlib.util import find_spec


@unittest.skipUnless(find_spec("cv2"), "requires optical flow")
class KnuckleReviewTests(unittest.TestCase):
    def vote(self, prior):
        return dict(
            candidate=prior,
            evidence="seated-pad-motion",
            alternatives=[dict(finger=prior, evidence="seated-pad-motion")],
        )

    def witness(self, camera, role, tissue):
        return dict(
            camera=camera,
            role=role,
            cost=0.9,
            second=1.4,
            tissue=tissue,
            roleCosts={"1": 1.4, "2": 0.9, "3": 1.8, "4": 2.0},
            knuckles=[dict(samples=9, following=8), dict(samples=12, following=9)],
        )

    def test_reidentification_requires_two_matching_anatomical_tracks(self):
        from knuckle_tracks import KnuckleReferences

        a, b = [self.witness(c, 2, [2, 2]) for c in ("front", "side")]
        for views, expected in (
            ([a], "L2"),
            ([a, dict(b, tissue=[2, 1])], "L2"),
            ([a, dict(b, roleCosts={"2": 0.9, "3": 1.4})], "L2"),
            ([a, b], "L3"),
        ):
            vote = self.vote("L2")
            KnuckleReferences.resolve(
                vote, vote["alternatives"][0], dict(views=views, preTravel=1.4, turnTravel=2.1)
            )
            self.assertEqual(vote["candidate"], expected)
            if expected == "L3":
                self.assertEqual(vote["alternatives"][1]["finger"], "L2")

    def test_support_needs_stationary_tissue_and_observed_opposite_motion(self):
        from knuckle_tracks import KnuckleReferences

        views = [self.witness(c, 3, [1, 1]) for c in ("front", "side")]
        for travel, turn, vs, expected in (
            (0.1, 0.4, views, None),
            (0.1, 1.5, views, "L2"),
            (1.2, 0.4, views, "L2"),
            (0.1, 0.4, views[:1], "L2"),
            (0.1, 0.4, [dict(v, tissue=[0, 1]) for v in views], "L2"),
        ):
            vote = self.vote("L2")
            KnuckleReferences.resolve(
                vote, vote["alternatives"][0], dict(views=vs, preTravel=travel, turnTravel=turn)
            )
            self.assertEqual(vote["candidate"], expected)

    def test_review_does_not_cross_source_time_gap(self):
        from knuckle_tracks import KnuckleReferences

        bank = KnuckleReferences.__new__(KnuckleReferences)
        vote = self.vote("L2")
        vote["alternatives"][0].update(intervals=[dict(frames=[4, 5])], sampleSize=[120, 80])
        rows = [dict(frame=i, ptsMs=30 * i + (200 if i >= 4 else 0)) for i in range(1, 7)]
        w = dict(
            turnOnset=dict(frames=[4, 5]),
            preFrames=rows[:3],
            frames=rows[3:],
            maxGapMs=60,
            strokeEvidence=dict(withLeadAndCurl=vote),
        )
        bank.review(w, None, None)
        self.assertNotIn("knuckleTrackAudit", w)
        self.assertEqual(vote["candidate"], "L2")
