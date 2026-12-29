"""就近采样和缓存复用边界，使用合成数据，不需要模型或比赛原片。"""

import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

import classify
from result_cache import ResultCache, fileStamp


class SamplingTest(unittest.TestCase):
    def classify(self, sampler):
        return classify.classifyVideo(Path("比赛.MP4"), {}, None, None, 0.4, 5, 2, sampler)

    def test_strong_majority_skips_full_decode(self):
        with patch.object(classify, "extractFrames") as exact, patch.object(
            classify, "scoreFrames", return_value=({"甲": [0.5, 0.6, 0.4]}, 0.6)
        ):
            self.assertEqual(self.classify(Mock(return_value=[None] * 5)), ("甲", 0.6, "native"))
            exact.assert_not_called()

    def test_ambiguous_votes_do_not_carry_over(self):
        for votes in ({"甲": [0.8, 0.7]}, {"甲": [0.6, 0.49, 0.48]},
                      {"甲": [0.7] * 3, "乙": [0.6] * 2}, {}):
            with self.subTest(votes=votes), patch.object(classify, "extractFrames") as exact, patch.object(
                classify, "scoreFrames", side_effect=[(votes, 0.8), ({"乙": [0.42, 0.44]}, 0.44)]
            ):
                self.assertEqual(self.classify(Mock(return_value=[None] * 5)), ("乙", 0.44, "exact"))
                exact.assert_called_once()

    def test_incomplete_fast_sample_uses_original_threshold(self):
        with patch.object(classify, "extractFrames"), patch.object(
            classify, "scoreFrames", return_value=({"甲": [0.9]}, 0.9)
        ) as score:
            self.assertEqual(self.classify(Mock(return_value=[None] * 4)), (None, 0.9, "exact"))
            score.assert_called_once()


class CompetitionLookupTest(unittest.TestCase):
    name = "261226 Zhengzhou Open 2026"
    comp = dict(id="ZhengzhouOpen2026", name="Zhengzhou Open 2026", start_date="2026-12-26")
    other = dict(comp, id="FMCZhengzhou2026", name="FMC Zhengzhou 2026")

    def test_recent_competition_missing_from_local_calendar(self):
        from archive_results import resolve_comp
        local = dict(past=[self.other], upcoming=[])
        online = dict(past=[], upcoming=[self.comp])
        with patch("archive_results.cached", side_effect=[local, online]), \
             patch("archive_results.read") as wca:
            self.assertEqual(resolve_comp(self.name), self.comp)
            wca.assert_not_called()

    def test_wca_fallback_checks_name_and_first_day(self):
        from archive_results import resolve_comp
        with patch("archive_results.cached", side_effect=OSError), \
             patch("archive_results.read", return_value=[self.other, self.comp]):
            self.assertEqual(resolve_comp(self.name), self.comp)
            with self.assertRaisesRegex(ValueError, "261226 Zhengzhou Open 2026"):
                resolve_comp("261227 Zhengzhou Open 2026")
            with self.assertRaisesRegex(ValueError, "未找到"):
                resolve_comp("261226 Zhengzhou")


class CompetitionFaceTest(unittest.TestCase):
    def test_center_crop_maps_box_and_landmarks_back_without_resizing_height(self):
        import numpy as np
        frame = np.zeros((500, 1000, 3), np.uint8)
        side = np.array([[700, 20, 80, 80] + [0] * 10 + [0.9]], dtype=float)
        center = np.array([[110, 60, 160, 180] + [180, 150] * 5 + [0.9]], dtype=float)
        with patch.object(classify, "_subjects", side_effect=[side, center]):
            result = classify._videoSubjects(frame, None, 1)
        self.assertEqual(result[0, :6].tolist(), [410, -10, 160, 180, 480, 80])

    def test_count_close_alternative_once_per_primary_face(self):
        refs = {"甲": [0.59, 0.58], "乙": [0.54], "丙": [0.50]}
        rec = Mock()
        rec.match.side_effect = lambda emb, ref, mode: ref
        alternatives = {}
        with patch.object(classify, "_videoSubjects", return_value=[1, 2]), patch.object(classify, "extractEmbedding"):
            classify.scoreFrames([None] * 5, refs, None, rec, 0.38, multiple=True, alternatives=alternatives)
        self.assertEqual(alternatives, {"甲": {"乙": 5}})
        refs["乙"] = [0.48]
        refs["丙"] = [0.40]
        self.assertIsNone(classify.matchFace(None, refs, rec, 0.38)[2])

    def test_roster_tiebreak_is_not_a_face_vote(self):
        from archive_match import prepare, likely_player
        for roster, count, peak, expected in [
            ("乙", 4, 0.64, "乙"), ("甲乙", 5, 0.64, "甲"), ("", 4, 0.64, "甲"),
            ("乙", 2, 0.64, ""), ("乙", 4, 0.80, ""),
        ]:
            with self.subTest(roster=roster, count=count, peak=peak):
                results = [dict(player=n, rounds=[]) for n in roster]
                ev = dict(faces={"甲": [0.62] * 4 + [peak]}, alternatives={"甲": {"乙": count}})
                row = {}
                prepare(Path("/比赛/甲/片段.MP4"), row, {}, ev, results)
                self.assertEqual(likely_player(row, results)[0], expected)
                self.assertNotIn("乙", row["faces"])
                self.assertNotIn("number", row)


    def test_pending_folder_conflict_requires_face_and_score(self):
        from archive_match import prepare
        idx = [dict(player=p, rounds=[], event="333", n=3, label="3x3 R3", id=p,
                    source="WCA", values=[t]) for p, t in [("甲", 776), ("乙", 478)]]
        path = Path("/比赛/甲/7.917 待核 原片.MP4")
        for count, expected in [(3, "甲"), (4, "乙")]:
            row = {}
            evidence = dict(display="4.789", reads=["4.789"] * count, faces={"乙": [0.65] * 5})
            prepare(path, row, {}, evidence, idx)
            self.assertEqual(row.get("player") or row["hint"], expected)

    def test_off_roster_never_wins_from_old_folder_or_votes(self):
        from archive_match import likely_player
        from archive_results import competed
        self.assertFalse(competed([0, -2, None]))
        self.assertTrue(competed([-1, 0]))
        index = [dict(player="乙", rounds=[])]
        old = dict(hint="甲", candidate="甲", faces=["甲"], votes={"甲": [0.9] * 5},
                   extraVotes={"甲": [0.85]}, runnerUp="甲")
        self.assertEqual(likely_player(old, index)[0], "")
        old["votes"]["乙"] = [0.57] * 3
        self.assertEqual(likely_player(old, index)[0], "乙")


class CacheTest(unittest.TestCase):
    def setUp(self):
        scratch = Path(__file__).resolve().parents[2] / ".tmp" / "scratch"
        scratch.mkdir(parents=True, exist_ok=True)
        temp = tempfile.TemporaryDirectory(dir=scratch)
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.photo = self.root / "person/甲/照.jpg"
        self.photo.parent.mkdir(parents=True)
        self.model = self.root / "model"
        self.video = self.root / "原片.mp4"
        for f in (self.photo, self.model, self.video):
            f.write_bytes(b"old")
        self.stamp = fileStamp(self.video)
        cache = self.cache()
        cache.record(self.video, self.stamp, "甲", 0.6)
        cache.save()

    def cache(self, threshold=0.4):
        return ResultCache(self.root / "results", self.root, self.root / "person",
                           [self.model], (5, 2, threshold, True))

    def test_competition_specific_library_and_cache(self):
        from archive_results import reference_names
        excluded = self.root / "person/乙"
        excluded.mkdir()
        (excluded / "照.jpg").write_bytes(b"ignored")
        names = reference_names(self.root / "person", {"J甲"})
        self.assertEqual(names, {"甲": "J甲"})
        with patch.object(classify, "imreadUnicode") as load, patch.object(classify, "detectLargestFace"), \
                patch.object(classify, "extractEmbedding"):
            db = classify.buildReferenceDb(self.root / "person", None, None, names=names, log=lambda _: None)
        load.assert_called_once_with(self.photo)
        self.assertEqual(set(db), {"J甲"})
        args = (self.root / "results", self.root, self.root / "person", [self.model], ())
        self.assertNotEqual(ResultCache(*args, names=names).path, ResultCache(*args, names={"乙": "乙"}).path)

    def test_only_reuse_unchanged_inputs(self):
        self.assertEqual(self.cache().lookup(self.video, self.stamp), ("甲", 0.6))
        self.assertIsNone(self.cache(0.5).lookup(self.video, self.stamp))
        for f in (self.photo, self.model):
            f.write_bytes(b"new")
            self.assertIsNone(self.cache().lookup(self.video, self.stamp))
            f.write_bytes(b"old")
        replacement = self.root / "新片.mp4"
        replacement.write_bytes(b"new")
        replacement.replace(self.video)
        self.assertIsNone(self.cache().lookup(self.video, fileStamp(self.video)))

    def test_unknown_is_reusable_but_invalid_paths_are_not(self):
        cache = self.cache()
        cache.record(self.video, self.stamp, None, 0.3)
        self.assertEqual(cache.lookup(self.video, self.stamp), (None, 0.3))
        cache.record(self.video, self.stamp, "../非法目录", 0.9)
        self.assertIsNone(cache.lookup(self.video, self.stamp))
        cache.path.write_bytes(b"{")
        self.assertIsNone(self.cache().lookup(self.video, self.stamp))


class ReviewTest(unittest.TestCase):
    def setUp(self):
        import json
        scratch = Path(__file__).resolve().parents[2] / ".tmp" / "scratch"
        scratch.mkdir(exist_ok=True, parents=True)
        temp = tempfile.TemporaryDirectory(dir=scratch)
        self.addCleanup(temp.cleanup)
        self.data = Path(temp.name)
        self.source = self.data / '比赛'
        self.output = self.data / '分类'
        self.pending = self.output / 'unknown'
        self.source.mkdir()
        self.pending.mkdir(parents=True)
        (self.data / "person/J甲").mkdir(parents=True)
        (self.data / "person/Rene\u0301").mkdir()
        self.status = self.data / "latest.json"
        self.status.write_text(json.dumps(dict(source=str(self.source), output=str(self.output),
                                               matched=0, unknown=3, groups={}, state="done")))
        self.files = ["A.mp4", "B.mp4", "C.mp4"]
        for file in self.files:
            (self.source / file).write_bytes(b"test")
            (self.pending / file).write_bytes(b"test")
        self.ids = [row["id"] for row in self.review()["clips"]]

    def review(self, entries=None, *, trash=None):
        from review import review
        return review(self.data, self.output, classify.VIDEO_EXTENSIONS, fileStamp, entries, trash=trash)

    def fakeTrash(self, path):
        return path.rename(self.data / f"{path.parent.name}-{path.name}")

    def test_move_review_operates_only_on_sorted_original(self):
        import json
        state = json.loads(self.status.read_bytes())
        state["mode"] = "move"
        self.status.write_text(json.dumps(state))
        for name in self.files:
            (self.source / name).unlink()
        self.source.rmdir()
        listing = self.review()
        self.assertEqual(listing["mode"], "move")
        first, second, _ = [row["id"] for row in listing["clips"]]
        inode = (self.pending / "A.mp4").stat().st_ino
        self.review({first: "甲"})
        self.assertEqual((self.output / "J甲/A.mp4").stat().st_ino, inode)
        with patch("review._trashItem", side_effect=self.fakeTrash) as move:
            for scope in ("trash-copy", "trash-both"):
                with self.assertRaises(ValueError):
                    self.review({"id": second}, trash=scope)
            self.review({"id": second}, trash="trash-original")
            move.assert_called_once_with(self.pending / "B.mp4")
        self.assertEqual(json.loads(self.status.read_bytes())["unknown"], 1)

    def test_move_does_not_replace_an_existing_video(self):
        src = self.source / "A.mp4"
        dest = self.pending / src.name
        dest.write_bytes(b"existing")
        with self.assertRaises(FileExistsError):
            classify.fileVideo(src, dest, False)
        self.assertEqual(dest.read_bytes(), b"existing")
        self.assertEqual(src.read_bytes(), b"test")

    def test_trash_scopes_keep_other_clips_and_counts(self):
        import json
        manifest = self.output / "分类清单.csv"
        manifest.write_text("原文件名,匹配目录,最高相似度,分类副本相对路径\n" +
                            "".join(f"{f},未识别,0.2,unknown/{f}\n" for f in self.files), encoding="utf-8-sig")
        with patch("review._trashItem", side_effect=self.fakeTrash):
            self.review({"id": self.ids[0]}, trash="trash-copy")
            self.review({"id": self.ids[1]}, trash="trash-both")
        self.assertTrue((self.source / "A.mp4").exists())
        self.assertFalse((self.source / "B.mp4").exists())
        self.assertEqual([c["id"] for c in self.review()["clips"]], [self.ids[2]])
        state = json.loads(self.status.read_text())
        self.assertEqual((state["unknown"], state["matched"], state["trashed"]), (1, 0, 2))
        csv = manifest.read_text(encoding="utf-8-sig")
        self.assertIn("A.mp4,已移到废纸篓（仅副本）,,", csv)
        self.assertIn("B.mp4,已移到废纸篓（原片和副本）,,", csv)
        self.review({self.ids[2]: "甲"})
        self.assertTrue((self.output / "J甲/C.mp4").is_file())

    def test_trash_rejects_stale_or_different_files(self):
        (self.source / "A.mp4").write_bytes(b"else")
        newID = self.review()["clips"][0]["id"]
        with patch("review._trashItem") as move:
            for payload, scope in (({"id": self.ids[0]}, "trash-copy"), ({"id": newID}, "trash-both"),
                                   ({"id": self.ids[1], "extra": "C.mp4"}, "trash-copy")):
                with self.assertRaises(ValueError):
                    self.review(payload, trash=scope)
            move.assert_not_called()

    def test_same_stream_needs_no_video_reads(self):
        from review import _sameContent
        original, copy = self.source / "B.mp4", self.pending / "B.mp4"
        with patch("review._contentID", return_value=12), patch.object(Path, "open", side_effect=AssertionError):
            self.assertTrue(_sameContent(original, copy))

    def test_different_or_missing_stream_ids_require_full_comparison(self):
        from review import _sameContent
        original, copy = self.source / "B.mp4", self.pending / "B.mp4"
        update = Mock()
        with patch("review._contentID", return_value=None):
            self.assertTrue(_sameContent(original, copy, update))
        update.assert_called_once_with(100)
        copy.write_bytes(b"tesX")
        with patch("review._contentID", side_effect=[9, 10]):
            self.assertFalse(_sameContent(original, copy))
        with patch("review._contentID", return_value=0):
            self.assertFalse(_sameContent(original, copy))

    def test_second_trash_failure_restores_copy(self):
        def fail(path):
            if path.parent == self.source:
                raise OSError("trash unavailable")
            return self.fakeTrash(path)
        before = self.status.read_bytes()
        with patch("review._trashItem", side_effect=fail), self.assertRaises(OSError):
            self.review({"id": self.ids[1]}, trash="trash-both")
        self.assertEqual(self.status.read_bytes(), before)
        for folder in (self.source, self.pending):
            self.assertEqual((folder / "B.mp4").read_bytes(), b"test")

    def test_name_match_and_notes(self):
        from review import _folder
        person = "Tymon Kolasiński"
        for raw in ("tymon", "TYMON KOLASINSKI", "Kolasinski"):
            self.assertEqual(_folder(raw, [person]), person)
        with self.assertRaises(ValueError):
            _folder("tymon", [person, "Tymon Smith"])
        with self.assertRaises(ValueError):
            self.review({self.ids[0]: "甲", self.ids[1]: "两人都有，需要裁剪"})
        self.assertEqual(len(self.review()["clips"]), 3)

    def test_apply_only_named_copies_and_reuse(self):
        import json
        manifest = self.output / "分类清单.csv"
        manifest.write_text("原文件名,匹配目录,最高相似度,分类副本相对路径\nA.mp4,未识别,0.4,unknown/A.mp4\n",
                            encoding="utf-8-sig")
        self.review({self.ids[0]: "甲", self.ids[1]: "René"})
        self.assertEqual([r["file"] for r in self.review()["clips"]], ["C.mp4"])
        self.assertTrue((self.output / "J甲/A.mp4").is_file())
        self.assertTrue((self.output / "Rene\u0301/B.mp4").is_file())
        self.assertIn("A.mp4,J甲,,J甲/A.mp4", manifest.read_text(encoding="utf-8-sig"))
        self.assertEqual(json.loads(self.status.read_text())["unknown"], 1)
        cache = ResultCache(self.data / "results", self.source, self.data / "person", [], ())
        video = self.source / "A.mp4"
        self.assertEqual(cache.lookup(video, fileStamp(video)), ("J甲", None))
        self.assertEqual(video.read_bytes(), b"test")
        video.write_bytes(b"different")
        self.assertIsNone(cache.lookup(video, fileStamp(video)))

    def test_no_escape_collision_or_stale_selection(self):
        for name in ("..", "../跨目录", "unknown", "bad/name"):
            with self.assertRaises(ValueError):
                self.review({self.ids[0]: name})
        with self.assertRaises(FileExistsError):
            self.collision()
        (self.pending / "B.mp4").write_bytes(b"changed")
        with self.assertRaises(ValueError):
            self.review({self.ids[0]: "甲", self.ids[1]: "乙"})
        self.assertTrue((self.pending / "A.mp4").is_file())

    def collision(self):
        (self.output / "乙").mkdir()
        (self.output / "乙/B.mp4").write_bytes(b"existing")
        self.review({self.ids[0]: "甲", self.ids[1]: "乙"})

    def test_rollback_on_status_failure(self):
        from review import _write
        def fail(path, content):
            if path == self.status:
                raise OSError("cannot save")
            _write(path, content)
        with patch("review._write", side_effect=fail), self.assertRaises(OSError):
            self.review({self.ids[0]: "甲", self.ids[1]: "新选手"})
        self.assertEqual(len(self.review()["clips"]), 3)
