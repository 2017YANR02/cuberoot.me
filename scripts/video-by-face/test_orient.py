"""方向元数据回归测试：uv run python -m unittest test_orient。"""

import io
import struct
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import orient_videos as orient


def videoBytes(matrix):
    def box(kind, payload):
        return struct.pack(">I4s", len(payload) + 8, kind) + payload

    tkhd = box(b"tkhd", bytes(40) + struct.pack(">9i", *matrix))
    mdia = box(b"mdia", box(b"hdlr", bytes(8) + b"vide"))
    return box(b"moov", box(b"trak", tkhd + mdia))


class OrientationTest(unittest.TestCase):
    def test_apply_preserves_rotated_translation_and_payload(self):
        scratch = Path(__file__).resolve().parents[2] / ".tmp" / "scratch"
        scratch.mkdir(parents=True, exist_ok=True)
        for rotation, translation in ((90, (196608, -131072)), (180, (-131072, -196608)), (270, (-196608, 131072))):
            with self.subTest(rotation=rotation), tempfile.TemporaryDirectory(dir=scratch) as directory:
                path = Path(directory) / "测试.MOV"
                original = (*orient.DISPLAY_MATRICES[0][:6], 131072, 196608, 1073741824)
                payload = b"unchanged video payload"
                path.write_bytes(videoBytes(original) + payload)
                with patch.object(orient, "_moveToRecycleBin") as recycle:
                    orient.applyDisplayRotation(path, rotation)
                    recycle.assert_called_once_with(path)
                expected = (*orient.DISPLAY_MATRICES[rotation][:6], *translation, 1073741824)
                self.assertEqual(path.read_bytes(), videoBytes(expected) + payload)

    def test_rotations_with_translation(self):
        for rotation, matrix in orient.DISPLAY_MATRICES.items():
            for translation in ((0, 0), (70778880, 0), (-65536, 65536)):
                with self.subTest(rotation=rotation, translation=translation):
                    translated = (*matrix[:6], *translation, matrix[8])
                    with patch.object(Path, "open", return_value=io.BytesIO(videoBytes(translated))):
                        self.assertEqual(orient.readDisplayRotation(Path("测试.MOV")), rotation)

    def test_existing_rotation_skips_detection_and_write(self):
        matrix = (0, 65536, 0, -65536, 0, 0, 70778880, 0, 1073741824)
        with patch.object(Path, "open", return_value=io.BytesIO(videoBytes(matrix))), patch.object(orient, "extractFrames") as frames:
            result = orient.detectOrientation(Path("测试.MOV"))
            self.assertEqual(result.rotation, 0)
            self.assertIn("270°", result.reason)
            frames.assert_not_called()

    def test_unsupported_transforms_are_preserved(self):
        for index, value in ((0, 131072), (0, -65536), (2, 1), (8, 1)):
            matrix = list(orient.DISPLAY_MATRICES[0])
            matrix[index] = value
            with self.subTest(index=index, value=value):
                with patch.object(Path, "open", return_value=io.BytesIO(videoBytes(matrix))), patch.object(orient, "extractFrames") as frames:
                    self.assertIsNone(orient.detectOrientation(Path("测试.MOV")).rotation)
                    frames.assert_not_called()


if __name__ == "__main__":
    unittest.main()
