import unittest
from types import SimpleNamespace

import numpy as np

from opening_visible_face import anchored_cells, face_grids, matched_face, pale_seam_opens


class VisibleFaceTest(unittest.TestCase):
    def setUp(self):
        self.center = np.array([115.0, 102.0])
        self.u = np.array([22.0, -12.0])
        self.v = np.array([12.0, 22.0])
        self.face = (220.0, self.center, self.u, self.v)
        self.row = self.center - self.v

    def patches(self, centers):
        return [SimpleNamespace(center=np.asarray(c)) for c in centers]

    def test_external_hand_patches_cannot_supply_a_row_or_anchors(self):
        candidates = self.patches([self.row + i * self.u for i in (-1, 0, 1)])
        geometry = matched_face(candidates, [self.face])
        self.assertIsNotNone(geometry)
        fingers = self.patches([p.center + 4 * self.v for p in candidates])
        self.assertIsNone(matched_face(fingers, [self.face]))
        supports = self.patches([self.center - self.u, self.center + self.v])
        self.assertEqual(set(anchored_cells(supports + fingers, geometry)), {(-1, 1), (0, 2)})

    def test_untextured_face_cannot_create_a_departure(self):
        image = np.full((200, 230, 3), 150, np.uint8)
        self.assertFalse(face_grids(image, self.center))
        self.assertFalse(pale_seam_opens([image[:, :, 0]] * 5, [image] * 5, (self.row, self.u, self.v)))
