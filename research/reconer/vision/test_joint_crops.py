import tempfile
import unittest
from pathlib import Path

import numpy as np

try:
    import cv2
except ModuleNotFoundError:
    cv2 = None


@unittest.skipIf(cv2 is None, "requires the vision registration extra")
class CropTests(unittest.TestCase):
    def test_crop_mapping_is_isotropic_with_offscreen_padding(self):
        from joint_crops import CROP, crop_image, hand_box
        rgb = np.zeros((70, 100, 3), np.uint8)
        rgb[14:17, 4:7] = 255
        joints = np.array([[-10, 0], [20, 30]])
        box = hand_box(joints, rgb.shape)
        patch, origin, span = crop_image(rgb, box)
        ys, xs = np.nonzero(patch[:, :, 0] > 150)
        projected = origin + np.array([np.median(xs), np.median(ys)])*span/CROP
        np.testing.assert_allclose(projected, [5, 15], atol=0.6)
        self.assertLess(origin[0], 0)
        self.assertAlmostEqual(span, 40.5, places=4)

    def test_hidden_targets_never_supervise_locations_and_image_needs_no_labels(self):
        import json
        from types import SimpleNamespace
        import shutil
        from PIL import Image
        from joint_crops import CropPredictor, fit
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            view = root/"0"
            view.mkdir()
            labels, rows = [], []
            for i in (1, 2, 3):
                rgb = np.zeros((60, 90, 3), np.uint8)
                rgb[:, i*10:i*10+20] = 150
                Image.fromarray(rgb).save(view/f"{i:03}.png")
                hands = {k: [[20+j, 20+i, 1 if j == 8 else 0] for j in range(21)] for k in "LR"}
                labels.append(dict(frame=i, hands=hands))
                rows.append(dict(frame=i))
            (view/"labels.json").write_text(json.dumps(labels))
            windows = root/"train.json"
            windows.write_text(json.dumps([dict(id="example/0", group="take", boundary="synthetic", frames=rows)]))
            model = root/"model.npz"
            fit(SimpleNamespace(paired=root, windows=windows, model=model, samples=3, whole_frame=False, verify_surface=False))
            predictor = CropPredictor(model)
            from joint_references import attach, TARGETS
            augmented = root/"with-references.npz"
            windows.write_text(json.dumps([dict(id="second/0", group="second", boundary="synthetic", frames=rows)]))
            attach(SimpleNamespace(base_model=model, paired=root, windows=windows, model=augmented, samples=3))
            extended = CropPredictor(augmented)
            self.assertEqual(extended.groups, {"take", "second"})
            from joint_references import attach_root_visibility
            calibration = []
            for camera in range(1, 6):
                camera_dir = root/str(camera)
                shutil.copytree(view, camera_dir)
                calibration.append(dict(id=f"cal/{camera}", group="calibration", boundary="synthetic",
                                        cameraGroup="shared", frames=rows[:1]))
            calibrated = root/"with-visibility.npz"
            args = SimpleNamespace(base_model=augmented, paired=root, windows=windows, model=calibrated, samples=1)
            windows.write_text(json.dumps(calibration))
            with self.assertRaisesRegex(ValueError, "distinct camera placements"):
                attach_root_visibility(args)
            for camera, window in enumerate(calibration):
                window["cameraGroup"] = str(camera)
            windows.write_text(json.dumps(calibration))
            attach_root_visibility(args)
            verified = CropPredictor(calibrated)
            self.assertIn("calibration", verified.groups)
            self.assertEqual(len(verified.root_visibility.states), 5)
            tip_model = root/"with-tips.npz"
            attach(SimpleNamespace(base_model=calibrated, paired=root, windows=windows, model=tip_model, samples=1),
                   fingertips=True)
            tip_predictor = CropPredictor(tip_model)
            for camera in range(1, 6):
                shutil.rmtree(root/str(camera))
            (view/"labels.json").unlink()
            points, states, _ = predictor.observe(view/"001.png")
            tip_points, tip_states, _ = tip_predictor.observe(view/"001.png")
            for j in (7, 11, 27, 31):
                self.assertIsNone(tip_points[j])
                self.assertEqual(tip_states[j], "unknown")
            with self.assertRaisesRegex(ValueError, "Duplicate training image"):
                tip_predictor.observe(view/"001.png", check_duplicate=True)
            revised, _, _ = extended.observe(view/"001.png")
            self.assertEqual(verified.observe(view/"001.png")[0], revised)
            with self.assertRaisesRegex(ValueError, "Duplicate training image"):
                verified.observe(view/"001.png", check_duplicate=True)
            for j, (before, after) in enumerate(zip(points, revised, strict=True)):
                if divmod(j, 20) not in TARGETS:
                    self.assertEqual(before, after)
            with self.assertRaisesRegex(ValueError, "Duplicate training image"):
                extended.observe(view/"001.png", check_duplicate=True)
            self.assertEqual(states[7], "visible")
            self.assertEqual(states[8], "occluded")
            self.assertIsNotNone(points[7])
            self.assertEqual([i for i,p in enumerate(points) if p is not None], [7, 27])
            with self.assertRaisesRegex(ValueError, "Duplicate training image"):
                predictor.observe(view/"001.png", check_duplicate=True)

    def test_tip_requires_visible_distinct_views_and_beats_hidden_matches(self):
        from tip_references import supported_tip
        tip = np.array([12., 16.])
        visible = (.025, tip, 1, "front")
        peer = (.03, tip+1, 1, "oblique")
        hidden = (.05, tip, 0, "back")
        self.assertIsNone(supported_tip([visible, visible, hidden]))
        self.assertIsNone(supported_tip([visible, peer]))
        self.assertIsNone(supported_tip([visible, peer, (.025, tip, 0, "back")]))
        self.assertIsNone(supported_tip([visible, (.03, tip+10, 1, "oblique"), hidden]))
        self.assertIsNone(supported_tip([visible, (.001, tip, -1, "oblique"), hidden]))
        result = supported_tip([visible, peer, hidden])
        self.assertTrue(np.all((result >= tip) & (result <= tip+1)))

    def test_surface_gate_rejects_occluders_and_ignores_unknown_references(self):
        from joint_crops import supported_surface
        bank = np.array([[0., 1.], [0., 1.1], [8., 8.], [0., 1.01]])
        labels = np.array([1, 1, 0, -1])
        self.assertTrue(supported_surface(bank[0], bank, labels))
        self.assertFalse(supported_surface(bank[2], bank, labels))
        self.assertFalse(supported_surface(bank[0], bank, np.array([1, -1, 0, -1])))

    def test_registered_votes_require_visible_consensus(self):
        from joint_references import consensus
        p = np.array([41., 20.])
        self.assertIsNone(consensus([(p, 1., 1), (p, 1., -1)]))
        self.assertIsNone(consensus([(p, 1., 1), (p+10, 1., 1)]))
        self.assertIsNone(consensus([(p, .1, 1), (p+1, .1, 1), (p, .8, 0)]))
        np.testing.assert_allclose(consensus([(p, 1., 1), (p+1, 1., 1)]), p+.5)

    def test_mcp_veto_requires_independent_labeled_cameras_and_visible_alternative(self):
        from joint_references import RootVisibility
        order = np.arange(7)
        cameras = np.array([1, 1, 2, 3, 4, 5, 6])
        costs = np.array([.02, .03, .04, .05, .06, .07, .105])
        labels = np.array([0, -1, 0, 0, 0, 1, 1])
        self.assertTrue(RootVisibility.veto(order, costs, labels, cameras))
        for invalid in (np.zeros_like(labels), np.array([0, 0, -1, -1, 0, 1, 1])):
            self.assertFalse(RootVisibility.veto(order, costs, invalid, cameras))
        self.assertFalse(RootVisibility.veto(order, costs, labels, cameras % 3))
        self.assertFalse(RootVisibility.veto(order, costs + 1, labels, cameras))
        self.assertFalse(RootVisibility.veto(order, costs, 1-labels.clip(0), cameras))

    def test_mcp_verification_only_withdraws_reported_non_thumb_roots(self):
        from joint_references import RootVisibility, SIZE, hand_signature, cube_signature
        rgb = np.zeros((SIZE[1], SIZE[0], 3), dtype=np.uint8)
        hand = hand_signature(rgb, True)
        cube = cube_signature(rgb)
        descriptors = np.tile(hand, (6, 2, 1))
        descriptors[-1] += .3
        labels = np.ones((6, 2, 4), dtype=np.int8)
        labels[:5, 0, 0] = 0
        gate = RootVisibility(dict(mcp_hands=descriptors, mcp_cubes=np.tile(cube, (6, 1)),
                                   mcp_states=labels, mcp_cameras=np.arange(6)))
        points = [[40., 60.] for _ in range(40)]
        states = ["visible"] * 40
        points[8], states[8] = None, "occluded"
        expected = list(points)
        expected[4] = None
        gate.verify(rgb, points, states)
        self.assertEqual(points, expected)
        self.assertEqual(states[4], "unknown")
        self.assertEqual(states[8], "occluded")
        self.assertEqual(states.count("visible"), 38)

    def test_palm_template_recovers_local_displacement(self):
        from joint_references import match_palm_region, palm_features
        rng = np.random.default_rng(124)
        rgb = rng.integers(0, 255, size=(80, 120, 3), dtype=np.uint8)
        target = np.roll(rgb, 3, axis=1)
        _, point = match_palm_region(palm_features(rgb), palm_features(target), [50., 40.])
        np.testing.assert_allclose(point, [53*1.5, 40*1.5])
