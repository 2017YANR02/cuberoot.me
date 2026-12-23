"""
OCR Pipeline Regression Test
Run: python test_ocr.py
"""
import sys
from pathlib import Path
import unittest

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from ocr_timer import _generateDigitTemplate, _recognizeFrame, readTimer

VIDEO_DIR = Path(__file__).resolve().parents[2] / ".local-data" / "video-by-face" / "windows" / "video"

GOOD = VIDEO_DIR / "good"
FAIL = VIDEO_DIR / "fail"

class DisplayTest(unittest.TestCase):
    def test_stale_neighbor_cannot_outvote_center_stop(self):
        from unittest.mock import patch
        import timer_review as timer
        frame = np.zeros((10, 20, 3), dtype=np.uint8)
        def sample(path, seconds, count, timestamps):
            timestamps.extend([6.8 + i * 0.05 for i in range(12)])
            return [frame] * 12

        mixed = ["3.999", "7.917", "4.333", "4.556", "4.667", "4.778", "4.789",
                 "7.917", "7.917", None, None, None]
        center = ["4.667", "4.778"] + ["4.789"] * 6 + [None] * 4
        with patch.object(timer, "extractLastFrames", sample), patch.object(
            timer, "_recognizeFrame", side_effect=mixed
        ), patch.object(timer, "_readDarkPanel", side_effect=center):
            self.assertEqual(timer.display_evidence(None)[0], "4.789")

    def test_dim_leading_one_and_actual_single_digit(self):
        frame = np.zeros((280, 400, 3), dtype=np.uint8)
        for i, digit in enumerate("6352"):
            x = 133 + 43 * i
            mask = _generateDigitTemplate(digit, 36, 54, 6)
            frame[100:154, x:x+36, 2] = (mask > 0) * 230
        self.assertEqual(_recognizeFrame(frame, strictSpacing=True), "6.352")
        # 一截干扰光不应补成十位，两个对齐的暗红竖段才构成 1。
        frame[104:126, 116:124, 2] = 150
        self.assertEqual(_recognizeFrame(frame, strictSpacing=True), "6.352")
        frame[130:151, 116:124, 2] = 150
        self.assertEqual(_recognizeFrame(frame, strictSpacing=True), "16.352")


def run_tests():
    passed = 0
    failed = 0
    known_fail = 0

    print("=" * 50)
    print("  OCR Timer Regression Test")
    print("=" * 50)

    if GOOD.exists():
        print(f"\n[GOOD] Expected to pass ({GOOD}):")
        for v in sorted(GOOD.glob("*.[Mm][Pp]4")):
            r = readTimer(v)
            ok = r == v.stem
            status = "OK  " if ok else "FAIL"
            print(f"  [{status}] {v.name}: {r} (expect: {v.stem})")
            if ok:
                passed += 1
            else:
                failed += 1

    if FAIL.exists():
        print(f"\n[FAIL] Known failures ({FAIL}):")
        for v in sorted(FAIL.glob("*.[Mm][Pp]4")):
            r = readTimer(v)
            ok = r == v.stem
            status = "FIXED" if ok else "still FAIL"
            print(f"  [{status}] {v.name}: {r} (expect: {v.stem})")
            known_fail += 1

    print(f"\n{'=' * 50}")
    print(f"  Passed : {passed}")
    print(f"  Failed : {failed}")
    print(f"  Known  : {known_fail} (in fail/)")
    if not passed and not failed:
        print("没有可用的正例，此次只记录观察结果。")
    elif failed == 0:
        print("  ALL GOOD ✓")
    print("=" * 50)
    return int(failed > 0)

if __name__ == "__main__":
    sys.exit(run_tests())
