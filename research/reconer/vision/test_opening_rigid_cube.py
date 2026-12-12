import unittest

import cv2
import numpy as np

from opening_rigid_cube import same_cube_through_pickup, static_stickers


class RigidVetoTest(unittest.TestCase):
    def test_late_sticker_change_survives_an_initially_static_window(self):
        base = np.full((160, 180, 3), 24, np.uint8)
        colors = [(0, 0, 240), (20, 210, 0), (240, 15, 0)]
        patches = []
        for row in range(3):
            for col in range(3):
                x, y = 48 + col*26, 46 + row*26
                q = np.float32([[x, y], [x+22, y], [x+22, y+22], [x, y+22]])
                cv2.fillConvexPoly(base, q.astype(int), colors[(row+col) % 3])
                patches.append(q)
        still = [base]*11
        center = np.array([85, 84])
        self.assertTrue(static_stickers(still, patches, center, 23))
        moved = base.copy()
        cv2.fillConvexPoly(moved, patches[1].astype(int), colors[2])
        self.assertFalse(static_stickers([*still, moved], patches, center, 23))
        self.assertFalse(static_stickers(still, patches[:5], center, 23))
        self.assertFalse(same_cube_through_pickup(still, []))
