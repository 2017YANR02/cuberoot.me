import unittest

import cv2
import numpy as np

from opening_outlined_strip import aligned_cells, strip_shifts


class OutlinedStripTests(unittest.TestCase):
    def measure(self, body_offsets, layer_offsets, visible=True):
        images = []
        mid = np.array([100, 54])
        row = mid, np.array([28, 0]), np.array([0, 28])
        for body, layer in zip(body_offsets, layer_offsets):
            im = np.full((160, 200, 3), 28, np.uint8)
            for x, color in zip((-1, 0, 1), ((200, 90, 25), (200, 90, 25), (175, 190, 190))):
                center = mid + [28 * x + body + layer, 0]
                cv2.rectangle(im, tuple(center - 13), tuple(center + 13), color, -1)
            images.append(cv2.cvtColor(im, cv2.COLOR_BGR2LAB))
        fits = [np.float32([[1, 0, b], [0, 1, 0]]) for b in body_offsets[1:]]
        mask = np.full(images[0].shape[:2], 255 if visible else 0, np.uint8)
        return list(strip_shifts(images, fits, row, mask))

    def test_same_color_neighbors_can_depart_after_a_quiet_exposure(self):
        self.assertEqual(self.measure([0, -1, 1, 2], [0, 0, -3, -9]), [(-1, True)])

    def test_rigid_motion_and_hidden_material_do_not_vote(self):
        self.assertFalse(self.measure([0, -2, 3, 8], [0, 0, 0, 0]))
        self.assertFalse(self.measure([0, 0, 0, 0], [0, 0, -3, -9], visible=False))

    def test_flow_needs_two_adjacent_cells_leaving_the_body_in_the_strip_direction(self):
        row = np.array([72, 48]), np.array([24, 0]), np.array([0, 24])
        prev = np.zeros((96, 144, 2), np.float32)
        current = prev.copy()
        current[:, :, 0] = 3  # rigid displacement common to the entire face
        fits = [np.eye(2, 3), np.float32([[1, 0, 3], [0, 1, 0]])]
        visible = np.full(prev.shape[:2], 255, np.uint8)

        def agrees():
            return aligned_cells([prev, current], fits, row, visible, 1)

        self.assertFalse(agrees())
        current[36:61, 36:61, 0] += 5
        self.assertFalse(agrees())
        current[36:61, 61:85, 0] += 5
        self.assertTrue(agrees())
        current[36:61, :, 1] += 9
        self.assertFalse(agrees())
