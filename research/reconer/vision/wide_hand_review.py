"""Use wider, source-verified hand landmarks as proposals for the native contact check."""
import hashlib
import json
import subprocess
from pathlib import Path

import numpy as np

from joint_contact_gap import review_joint_gap
from joint_crops import load_rgb
from synthetic_fingers import DIGITS, paired_view


def review_wide_hands(window, folder, source_root):
    if not window.get("jointContactGapAudit") or window["strokeEvidence"]["withLeadAndCurl"]["candidate"]:
        return
    a, b = window["turnOnset"]["frames"]
    rows = [r for r in window["preFrames"]+window["frames"] if a-9 <= r["frame"] <= b+4]
    crop = window.get("handCrop")
    source = source_root/paired_view(window, source=True) if crop else folder
    paths = []
    sizes = {}
    images = {}
    offset = np.asarray(crop["xywh"][:2] if crop else [0, 0])
    verified = []
    for row in rows:
        frame = row["frame"]
        path = source/f"{frame:03}.png"
        if crop and not a-3 <= frame <= b+1 and not path.is_file():
            continue
        verified.append(row)
        image = load_rgb(path)
        images[frame] = image
        sizes[frame] = np.asarray(image.shape[1::-1])
        if crop:
            x, y, width, height = crop["xywh"]
            if (sizes[frame].tolist() != crop["sourceSize"] or hashlib.sha256(image).hexdigest() != row["sourceRgbHash"]
                    or not np.array_equal(image[y:y+height, x:x+width], load_rgb(folder/path.name))):
                raise ValueError(f"Hand context does not match the input exposure: {path}")
        paths.append(path)
    helper = Path(__file__).with_name("observe_wide_hands.swift")
    proc = subprocess.run(["swift", helper, *paths], check=True, capture_output=True)
    observations = json.loads(proc.stdout)
    trials = {}
    votes = []
    distal = {}
    hydrated_views = {}
    for view in ("original", "reflected"):
        hydrated = []
        for row in verified:
            frame = row["frame"]
            hands = observations[f"{frame:03}"][view]
            pose = {digit: [None if xy is None else (np.asarray(xy)*sizes[frame]-offset).tolist()
                            for xy in hands.get(digit, [None]*4)] for digit in DIGITS}
            hydrated.append(dict(row, handPose=pose, tipSupport={
                digit: "references" if coords[-1] is not None else "unknown" for digit, coords in pose.items()
            }))
        hydrated_views[view] = hydrated
        distal[view] = {str(r["frame"]): {digit: coords[2:] for digit, coords in r["handPose"].items()}
                        for r in hydrated if r["frame"] in (a, b)}
        trial_vote = dict(candidate=None, evidence="unknown", alternatives=[])
        trial = dict(window, preFrames=[r for r in hydrated if r["frame"]<b],
                     frames=[r for r in hydrated if r["frame"]>=b], strokeEvidence={"withLeadAndCurl":trial_vote})
        review_joint_gap(trial, folder)
        trials[view] = trial["jointContactGapAudit"]["candidates"]
        votes.append(trial_vote)
    audit = window["wideHandContactAudit"] = dict(frames=[a, b], proposals=trials, distalJointsAndTips=distal)
    digit = votes[0]["candidate"]
    if digit is None and votes[1]["candidate"] is None:
        from bracket_contact import bracket_review, bracket_vote
        cropped = [load_rgb(folder/f"{f:03}.png") for f in (a,b)]
        brackets = {view: bracket_review(hydrated, images, cropped, offset, [a,b], window["maxGapMs"])
                    for view, hydrated in hydrated_views.items()}
        audit["separatedAnchors"] = brackets
        decision = bracket_vote(brackets, next(r["pitch"] for r in rows if r["frame"] == a), cropped[0].shape)
        if decision:
            audit["confirmed"] = decision["candidate"]
            window["strokeEvidence"]["withLeadAndCurl"] = decision
        return
    if digit is None or votes[1]["candidate"] != digit:
        return
    original, reflected = [v["alternatives"][0] for v in votes]
    centers = [np.asarray(trials[view][digit]["padCenters"]) for view in ("original", "reflected")]
    pitch = next(r["pitch"] for r in rows if r["frame"] == a)
    if original["sticker"] == reflected["sticker"] and np.max(np.linalg.norm(centers[0]-centers[1], axis=1)) < .15*pitch:
        audit["confirmed"] = digit
        original["anatomicalSource"] = "wide-hand-pose-with-reflection-check"
        window["strokeEvidence"]["withLeadAndCurl"] = votes[0]
