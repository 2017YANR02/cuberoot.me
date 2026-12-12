import hashlib
import json
import unittest
from importlib.util import find_spec
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import numpy as np
from PIL import Image


@unittest.skipUnless(find_spec("cv2"), "requires the vision registration extra")
class HandCropTests(unittest.TestCase):
    def test_fixed_native_rectangle_and_uncertain_localization(self):
        from prepare_hand_crops import fixed_box
        samples = [np.array([150+i, 98, 52]) for i in range(5)]
        self.assertEqual(fixed_box((320, 220), samples), (74, 46, 156, 104))
        self.assertEqual(fixed_box((240, 160), samples), (0, 0, 240, 160))
        self.assertEqual(fixed_box((320, 220), samples[:2]+[None]*3), (0, 0, 320, 220))

    def test_overlapping_windows_retain_exact_pixels_and_provenance(self):
        from prepare_hand_crops import prepare
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = root/"42"
            source.mkdir()
            pixels = np.random.default_rng(7).integers(0, 256, (220, 320, 3), dtype=np.uint8)
            for i in range(3):
                Image.fromarray(pixels).save(source/f"{i:03}.png")
            rows = [dict(frame=i, ptsMs=i*40, upper={"label": [1, 1]}) for i in range(3)]
            window = dict(id="first", rgbView="42", group="one", preFrames=rows[:1],
                          frames=rows[1:], stroke=1, maxGapMs=80, boundary="coarse")
            out = root/"out"
            with patch("prepare_hand_crops.cube_extent", return_value=np.array([152, 98, 52])):
                prepare([window, dict(window, id="second")], root, out)
            prepared = json.loads((out/"windows.json").read_text())
            self.assertNotEqual(prepared[0]["rgbView"], prepared[1]["rgbView"])
            for w in prepared:
                self.assertEqual(w["handCrop"]["sourceView"], "42")
                x, y, width, height = w["handCrop"]["xywh"]
                row = w["preFrames"][0]
                self.assertEqual(row, dict(frame=0, ptsMs=0, sourceRgbHash=hashlib.sha256(pixels).hexdigest()))
                with Image.open(out/w["rgbView"]/"000.png") as im:
                    np.testing.assert_array_equal(np.asarray(im), pixels[y:y+height, x:x+width])
            with self.assertRaises(FileExistsError):
                prepare([window], root, out)
            with self.assertRaises(ValueError):
                prepare([window, dict(window, id="bad", frames=rows[::-1])], root, root/"bad")
            self.assertFalse((root/"bad").exists())

    def test_two_matching_neighbors_do_not_recover_the_same_color(self):
        from sticker_onset import match_visible_patches
        gray = np.random.default_rng(8).integers(0, 256, (48, 48), dtype=np.uint8)
        def patch_at(x):
            return dict(color=2, area=100., xy=np.array([x, 24.]))
        old = dict(patch_at(24), id="s")
        curr = [patch_at(24), patch_at(27)]
        match_visible_patches([old], curr, gray, gray)
        self.assertTrue(all("id" not in q for q in curr))
        match_visible_patches([old], curr[:1], gray, gray)
        self.assertEqual(curr[0]["id"], "s")
        detached = dict(patch_at(24), detached=True)
        match_visible_patches([dict(old, detached=True)], [detached], gray, gray)
        self.assertNotIn("id", detached)
        match_visible_patches([old], [detached], gray, gray)
        self.assertEqual(detached["id"], "s")

    def test_rigid_veto_requires_supported_motion_for_the_whole_clip(self):
        from sticker_onset import estimate_window
        for corners, expected in [([0., .02, .03], None), ([0., None, .03], [1, 2]),
                                  ([0., .04, .12], [1, 2])]:
            with self.subTest(corners=corners):
                rows = [dict(frame=i, ptsMs=40*i) for i in range(4)]
                w = dict(preFrames=[], frames=rows, maxGapMs=80, boundary="coarse", stroke=1,
                         handCrop=dict(xywh=[10, 10, 120, 80], sourceSize=[360, 240]))
                with patch("sticker_onset.measure", return_value=([{} for _ in rows], [0., .08, .2])), \
                        patch("sticker_onset.corner_onset", return_value=(None, corners)):
                    self.assertEqual(estimate_window(w, None, replace_geometry=True), expected)

    def test_scoring_projects_crop_points_to_original_labels(self):
        from score_synthetic_fingers import score
        source = dict(frame=3, hands={side: [[51, 49, 1]]*21 for side in ("L", "R")})
        w = dict(id="clip", rgbView="1", handCrop=dict(sourceView="42", xywh=[30, 40, 90, 60]),
                 frames=[dict(frame=3, pitch=10, rgbLandmarks=[[21, 9]]*8)])
        with TemporaryDirectory() as tmp:
            directory = Path(tmp)/"42"
            directory.mkdir()
            (directory/"labels.json").write_text(json.dumps([source]))
            self.assertEqual(score([w], directory.parent)["counts"]["located"], 8)
