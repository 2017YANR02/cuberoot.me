"""Score saved RGB predictions against Blender visibility and coordinates."""
import argparse
import json
from collections import Counter
from pathlib import Path

import numpy as np

from synthetic_fingers import DIGITS, paired_view, read, read_points


def source_xy(window, point):
    if "handCrop" in window:
        return np.add(point, window["handCrop"]["xywh"][:2])
    return point


def score(windows, paired, strokes=None):
    by_view, seen, totals, errors = {}, set(), Counter(), []
    for w in windows:
        view = paired_view(w, source=True)
        if view not in by_view:
            by_view[view] = {r["frame"]: r for r in read(paired / view / "labels.json")}
        for frame in w["frames"]:
            key = (view, frame["frame"])
            if key in seen:
                continue
            seen.add(key)
            expected = read_points(by_view[view][key[1]])
            for j, (observed, truth) in enumerate(zip(frame["rgbLandmarks"], expected, strict=True)):
                label = {-1: "unknown", 0: "occluded", 1: "visible"}[truth[2]]
                totals[label] += 1
                if observed is None:
                    continue
                totals[label + "Called"] += 1
                if label != "visible":
                    continue
                observed = source_xy(w, observed)
                distance = np.linalg.norm(truth[:2] - observed) / frame["pitch"]
                errors.append(float(distance))
                if distance <= 0.25:
                    totals["located"] += 1
                else:
                    # Other finger, same anatomical hand and joint (base or tip).
                    neighbor = expected[j ^ 2]
                    if neighbor[2] == 1 and np.linalg.norm(neighbor[:2] - observed) <= 0.25 * frame["pitch"]:
                        totals["neighborFingerHits"] += 1
    chains = []
    if strokes is not None:
        by_id = {w["id"]: w for w in windows}
        for result in strokes:
            call = next(p for p in result["predictions"] if p["channel"] == "joint")
            if call["candidate"] is None:
                continue
            w = by_id[result["id"]]
            frames = {row["frame"]: row for row in w["frames"]}
            digit = call["candidate"]
            records = []
            for f in call["frames"]:
                frame = frames[f]
                truth = read_points(by_view[paired_view(w, source=True)][f])
                j = 2 * DIGITS.index(digit)
                base, tip = truth[j:j+2]
                predicted = source_xy(w, frame["fingers"][digit]["tip"])
                error = np.linalg.norm(tip[:2] - predicted)/frame["pitch"]
                records.append({"frame": f, "visibleBase": bool(base[2] == 1), "visibleTip": bool(tip[2] == 1),
                                "tipErrorStickerWidths": round(float(error), 4)})
            supported = len(records) == 3 and all(r["visibleTip"] and r["tipErrorStickerWidths"] <= 0.25 for r in records)
            chains.append({"id": w["id"], "candidate": digit, "localizedVisibleTipAcrossChain": supported, "frames": records})
    return {"jointChains": chains, "frames": len(seen), "pointsPerFrame": len(DIGITS)*2, "counts": dict(totals),
            "toleranceStickerWidths": 0.25,
            "medianErrorStickerWidthsWhenCalledAndVisible": float(np.median(errors)) if errors else None}


def score_strokes(windows, labels, paired):
    """Compare three context settings against separately supplied driver and visibility labels."""
    truth = {row["id"]: row for row in labels}
    if len(truth) != len(labels) or len(windows) != len(truth) or {w["id"] for w in windows} != set(truth):
        raise ValueError("Expected one independent driver label per window")
    refs = {}
    reports = {}
    for mode in ("strokeOnly", "withLead", "withLeadAndCurl"):
        counts = Counter()
        second = {}
        pairs = {}
        for w in windows:
            key, view = w["id"], paired_view(w, source=True)
            label = truth[key]
            pred = w["strokeEvidence"][mode]
            driver, candidate = label["driver"], pred["candidate"]
            if driver not in DIGITS or label["evidence"] not in ("synthetic", "visible"):
                counts["unadjudicated"] += 1
                continue
            counts["total"] += 1
            counts["called"] += candidate is not None
            counts["correct"] += candidate == driver
            if w["stroke"] == 2:
                group = second.setdefault(driver, Counter())
                group[candidate or "unknown"] += 1
            if "sequenceId" in w:
                group = pairs.setdefault((view, w["sequenceId"]), {})
                if w["stroke"] in group:
                    raise ValueError(f"Duplicate stroke in sequence: {key}")
                group[w["stroke"]] = driver, candidate
            if candidate is None:
                continue
            winner = pred["alternatives"][0]
            counts[winner["evidence"]] += 1
            if winner["evidence"] == "visible-pair":
                if view not in refs:
                    refs[view] = {r["frame"]: r for r in read(paired / view / "labels.json")}
                rows = {r["frame"]: r for r in [*w["preFrames"], *w["frames"]]}
                supported = True
                j = 2 * DIGITS.index(candidate) + 1
                for f in winner["frames"]:
                    target = read_points(refs[view][f])[j]
                    tip = rows[f]["rgbLandmarks"][j]
                    supported &= (target[2] == 1 and tip is not None and
                                  np.linalg.norm(target[:2] - source_xy(w, tip)) <= 0.25 * rows[f]["pitch"])
                counts["correctWithTwoLocatedTips"] += bool(supported and candidate == driver)
        confusion = {}
        for pair in pairs.values():
            if 1 not in pair or 2 not in pair:
                continue
            (first, a), (last, b) = pair[1], pair[2]
            actual = "repeat" if first == last else "relay"
            predicted = "unknown" if None in (a, b) else "repeat" if a == b else "relay"
            confusion.setdefault(actual, Counter())[predicted] += 1
        reports[mode] = dict(counts=counts, secondStrokeByFinger=second, sequenceConfusion=confusion)
    return reports


def score_driver_joints(windows, labels, paired):
    """Audit the driving digit only. Never count a hidden or unknown point as located."""
    drivers = {r["id"]: r["driver"] for r in labels if r["evidence"] in ("visible", "synthetic")}
    counts = {k: Counter() for k in ("MCP", "PIP", "DIP", "tip")}
    refs, seen = {}, set()
    for window in windows:
        digit = drivers.get(window["id"])
        if digit not in DIGITS:
            continue
        side, view = digit[0], paired_view(window, source=True)
        start = 5 if digit[1] == "2" else 9
        other = 9 if start == 5 else 5
        if view not in refs:
            refs[view] = {r["frame"]: r["hands"] for r in read(paired / view / "labels.json")}
        for row in window["frames"]:
            key = (view, row["frame"], digit)
            if key in seen:
                continue
            seen.add(key)
            hand = refs[view][row["frame"]][side]
            for j, (name, pred) in enumerate(zip(counts, row["handPose"][digit], strict=True)):
                x, y, state = hand[start+j][:3]
                label = {-1: "unknown", 0: "occluded", 1: "visible"}[state]
                counts[name][label] += 1
                if "handVisibility" in row:
                    state_name = row["handVisibility"][digit][j]
                    counts[name][label+"As"+state_name.capitalize()] += 1
                if pred is None:
                    continue
                counts[name][label+"Called"] += 1
                if state != 1:
                    continue
                pred = source_xy(window, pred)
                tolerance = 0.25*row["pitch"]
                if np.linalg.norm(np.subtract(pred, [x, y])) <= tolerance:
                    counts[name]["located"] += 1
                else:
                    nx, ny, nv = hand[other+j][:3]
                    if nv == 1 and np.linalg.norm(np.subtract(pred, [nx, ny])) <= tolerance:
                        counts[name]["neighborFingerHits"] += 1
    return counts


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--predictions", required=True, type=Path)
    parser.add_argument("--paired", required=True, type=Path, help="Original view directories containing source-coordinate labels.json")
    parser.add_argument("--strokes", type=Path, help="Audit fingertip location on each reported joint chain")
    parser.add_argument("--stroke-labels", type=Path, help="Independently score flow-prestroke decisions")
    parser.add_argument("--verify-u-rig", type=Path, metavar="STICKERS_JSON",
                        help="Check expected U direction against fixed orthographic Blender sticker projections")
    args = parser.parse_args()
    windows = read(args.predictions)
    if args.verify_u_rig:
        from rig_turns import verify_windows
        travel = verify_windows(windows, args.paired, read(args.verify_u_rig))
    report = score(windows, args.paired, read(args.strokes) if args.strokes else None)
    if args.verify_u_rig:
        report["verifiedURigTravelDegrees"] = travel
    if args.stroke_labels:
        labels = read(args.stroke_labels)
        report["strokeAttribution"] = score_strokes(windows, labels, args.paired)
        report["driverJoints"] = score_driver_joints(windows, labels, args.paired)
    print(json.dumps(report, indent=2))
