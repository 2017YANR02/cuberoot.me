import unittest
from unittest.mock import patch

import cv2
import numpy as np

from opening_face_grid import review_face_grid


def grid_image(body, layer):
    image = np.full((240, 320, 3), 25, np.uint8)
    for row in range(3):
        for column, color in enumerate(((30, 180, 230), (210, 86, 33), (68, 212, 52))):
            x = 80 + column * 46 + body + (layer if row == 0 else 0)
            y = 80 + row * 24
            cv2.rectangle(image, (x, y), (x + 37, y + 15), color, -1)
    return image


class FaceGridTest(unittest.TestCase):
    def review(self, images, result, classifier):
        obs = dict(numbers=np.arange(8), rgb_paths=list(range(8)))
        with patch("opening_face_grid.native_frames", return_value=images):
            return review_face_grid(obs, result, None, None, classifier, 1)

    def test_rigid_motion_with_two_aligned_rows_cancels_body_only_proposal(self):
        result = dict(onset=[2, 3], driver=None, bodyReview=dict(
            evidence="relative-sticker-motion", previousOnset=None, upperDegrees=1.1, bodyDegrees=.8))
        images = [grid_image(x, 0) for x in (-3, 0, 3, 6)]
        self.assertIsNone(self.review(images, result, None)["onset"])

    def test_classifier_delay_requires_a_sustained_row_departure(self):
        original = dict(onset=[2, 3], driver="R3")
        images = [grid_image(0, shift) for shift in (0, 0, 0, 14, 25)]
        self.assertEqual(self.review(images, original, 3)["onset"], [3, 4])
        images[-1] = images[0]
        self.assertIs(self.review(images, original, 3), original)

    def test_corner_and_classifier_crossing_require_quiet_then_growing_slip(self):
        quiet = (0.0, 0.0, 0.005, 0.008)
        moving = (3.0, 2.0, 0.09, 0.19)
        obs = dict(numbers=np.arange(8), corner_start=[3, 4],
                   body_trace=[quiet, quiet, quiet, None, moving])
        result = dict(onset=[2, 3], driver="L2")
        refined = review_face_grid(obs, result, None, None, 3, 1)
        self.assertEqual((refined["onset"], refined["driver"]), ([3, 4], "L2"))
        obs["body_trace"][2] = moving
        self.assertIs(review_face_grid(obs, result, None, None, 3, 1), result)
