import math
import unittest

import numpy as np

from rig_turns import check_projected_turn, u_pivot_angle


class ProjectedTurnTests(unittest.TestCase):
    corners = ("origin", "x", "y")

    def rows(self, progress, sign, camera):
        rows = []
        for frame, degree in enumerate(progress):
            a = math.radians(sign * degree)
            c, s = math.cos(a), math.sin(a)
            basis = np.array(camera) @ np.array([[c, -s], [s, c]])
            origin = np.array([20, 40])
            points = dict(zip(self.corners, [origin, origin+basis[:, 0], origin+basis[:, 1]]))
            rows.append(dict(frame=frame, upper=points, degree=degree))
        return rows

    def test_direction_measured_through_reflected_camera(self):
        camera = [[-22, 3], [2, 9]]
        for move, sign in [("U", -1), ("U'", 1), ("U2", -1), ("U2'", 1)]:
            with self.subTest(move=move):
                self.assertAlmostEqual(u_pivot_angle(move, 90), sign * math.pi/2)
                rows = self.rows([90, 90, 110, 145, 180], sign, camera)
                self.assertEqual(check_projected_turn(move, rows, self.corners), 90)
                with self.assertRaisesRegex(ValueError, "observed"):
                    check_projected_turn(move, self.rows([0, 10], -sign, camera), self.corners)

    def test_unobservable_or_reversed_progress(self):
        for degrees, camera in [([0, 180], np.eye(2)), ([2, 2], np.eye(2)),
                                ([0, 30, 20], np.eye(2)), ([0, 6], [[10, 0], [0, 0]])]:
            with self.assertRaises(ValueError):
                check_projected_turn("U", self.rows(degrees, -1, camera), self.corners)
        for move, degree in [("R", 2), ("U", -2), ("U", math.nan)]:
            with self.assertRaises(ValueError):
                u_pivot_angle(move, degree)
