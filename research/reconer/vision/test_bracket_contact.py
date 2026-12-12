import unittest
from importlib.util import find_spec

import numpy as np


@unittest.skipUnless(find_spec("cv2"), "requires optical flow")
class BracketContactTests(unittest.TestCase):
    @staticmethod
    def observe(case):
        from bracket_contact import bracket_review

        rng = np.random.default_rng(32)
        skin = rng.integers(-18, 18, (4, 11, 24, 1)) + [158, 116, 99]
        colors = np.array([[170,22,24], [24,50,170], [29,147,38], [210,188,18], [224,57,24]])
        tiles = rng.integers(-12, 12, (5, 9, 10, 1)) + colors[:, None, None, :]
        rows, images = [], {}
        for f, shift in enumerate((0, 0, 0, 4, 6, 7)):
            image = np.full((108, 150, 3), 40, np.uint8)
            upper, contours, pose = {}, {}, {}
            for i, (x,y) in enumerate(((63,34), (78,34), (50,34), (64,18), (80,19))):
                if i == 0 and f >= 3:
                    continue  # Contact sticker hidden at and beyond the second exposure.
                if case != "stationary-layer":
                    x += shift
                image[y:y+9,x:x+10] = tiles[i]
                key = str(i)
                upper[key] = [x+4.5,y+4]
                contours[key] = [[[x,y], [x+9,y], [x+9,y+8], [x,y+8]]]
            for i, (digit,x,y) in enumerate((("R2",53,45),("R3",99,75),("L2",14,72),("L3",101,12))):
                if digit == "R2" and case != "stationary-pad":
                    x += shift
                image[y:y+11,x:x+24] = skin[i]
                pose[digit] = [None, None, [x+3,y+4], [x+23,y-1]]
            if case == "swapped-release" and f >= 4:
                pose["R2"], pose["R3"] = pose["R3"], pose["R2"]
            pts = f*25 + (150 if case == "missing-exposure" and f >= 3 else 0)
            rows.append(dict(frame=f, ptsMs=pts, pitch=17, upper=upper, upperContours=contours, handPose=pose,
                             body={"a":[20,64], "b":[40,75], "c":[70,81]}))
            images[f] = image
        return bracket_review(rows, images, [images[2], images[3]], np.zeros(2), [2,3], 50)

    def test_hidden_contact_requires_matching_return_paths_and_independent_stickers(self):
        from bracket_contact import bracket_vote

        for case in ("moving", "stationary-pad", "stationary-layer", "swapped-release", "missing-exposure"):
            with self.subTest(case=case):
                view = self.observe(case)
                vote = bracket_vote({"original":view, "reflected":view}, 17, (108,150,3))
                if case == "moving":
                    self.assertEqual(vote["candidate"], "R2")
                    self.assertIsNone(vote["alternatives"][0]["contactSticker"])
                    self.assertNotIn("0", vote["alternatives"][0]["neighborStickers"])
                else:
                    self.assertIsNone(vote)

    def test_a_visible_pad_in_one_orientation_cannot_overrule_the_other(self):
        from bracket_contact import bracket_vote

        views = dict(original=self.observe("moving"), reflected=self.observe("swapped-release"))
        self.assertIsNone(bracket_vote(views, 17, (108,150,3)))
