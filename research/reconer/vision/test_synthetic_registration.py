import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np

from synthetic_fingers import FlowRegistration, POINTS, SIZE, check_motion


class RegistrationTests(unittest.TestCase):
    def setUp(self):
        # Known translations make reverse consistency and timeline boundaries exact.
        self.rgb = np.full((80, 120, 3), 50, dtype=np.uint8)
        self.forward = np.zeros((80, 120, 2), dtype=np.float32)
        self.forward[:, :, 0] = 2
        self.reverse = -self.forward
        self.registration = FlowRegistration.__new__(FlowRegistration)

    def test_warp_rejects_border_color_and_inconsistent_return(self):
        point = np.array([15.5, 20.25])
        def warp(point, rgb, reverse):
            return self.registration.transfer(point, self.rgb, rgb, self.forward, reverse)
        np.testing.assert_allclose(warp(point, self.rgb, self.reverse), [17.5, 20.25])
        self.assertIsNone(warp([118, 40], self.rgb, self.reverse))
        self.assertIsNone(warp(point, self.rgb + 100, self.reverse))
        self.assertIsNone(warp(point, self.rgb, self.forward))

    def test_motion_requires_a_matching_neighbor_and_respects_missing_points_and_gaps(self):
        # The independently detected third point jumps away from both neighbors.
        tips = [10, 12, 45, 16, 80, None]
        times = [0, 80, 160, 240, 500, 580]
        rows = []
        for i, (tip, time) in enumerate(zip(tips, times, strict=True)):
            points = [None] * len(POINTS)
            points[1] = None if tip is None else [tip, 30]
            rows.append({"frame": i, "ptsMs": time, "rgbLandmarks": points})
        with patch("synthetic_fingers.image", return_value=(self.rgb, np.array(SIZE))), \
                patch.object(self.registration, "fields", return_value=(self.forward, self.reverse)):
            check_motion(rows, Path("."), 100, self.registration)
        self.assertEqual([r["rgbLandmarks"][1] for r in rows],
                         [[10, 30], [12, 30], None, None, [80, 30], None])


if __name__ == "__main__":
    unittest.main()
