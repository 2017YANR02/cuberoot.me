"""Attribute a short contact interval from a labeled fingertip and tracked RGB skin."""
from collections import Counter, deque

import numpy as np

from synthetic_fingers import DIGITS, SIZE, image
from tip_references import tip_features


def pad_samples(shot, digit, cv):
    """Sample one connected skin region, keeping the near and outer portions distinct."""
    row, skin, scale = shot["row"], shot["skin"], shot["scale"]
    tip = np.array(row["handPose"][digit][3]) * scale
    pitch = row["pitch"] * scale.mean()
    h, w = skin.shape
    y, x = np.mgrid[:h, :w]
    coords = np.stack((x, y), axis=2)
    radii = np.linalg.norm(coords-tip, axis=2)
    mask = (radii <= .85*pitch) & (skin > .28)
    for other in DIGITS:
        rival = row["handPose"][other][3]
        if other == digit or rival is None:
            continue
        rival = np.asarray(rival)*scale
        if np.linalg.norm(rival-tip) < .36*pitch:
            return None
        mask &= radii+.8 < np.linalg.norm(coords-rival, axis=2)
    y0, x0 = np.unravel_index(np.where(mask, radii, np.inf).argmin(), mask.shape)
    if not mask[y0, x0] or radii[y0, x0] > .23*pitch:
        return None
    _, components = cv.connectedComponents(mask.astype(np.uint8))
    take = (components == components[y0, x0]) & (x % 2 == 0) & (y % 2 == 0)
    points = coords[take].astype(float)
    near = radii[take] <= .40*pitch
    if near.sum() < 3:
        return None
    return points, near, radii[take] > .53*pitch


def track_samples(path, digit, samples, registration):
    points, near, far = samples
    ids = np.arange(len(points))
    tracked = points
    positions = [points]
    scale = path[0]["scale"]
    anchor = np.array(path[0]["row"]["handPose"][digit][3])
    centers = [anchor]
    for src, dst in zip(path, path[1:]):
        if not np.array_equal(scale, dst["scale"]):
            return None
        forward = src["row"]["frame"] < dst["row"]["frame"]
        fields = dst["fields"] if forward else src["fields"][::-1]
        kept, updated = [], []
        for i, point in enumerate(tracked):
            target = registration.transfer(point, src["rgb"], dst["rgb"], *fields)
            if target is not None and registration.sample(dst["skin"], target) > .28:
                kept.append(i)
                updated.append(target)
        if not kept:
            return None
        ids = ids[kept]
        if near[ids].sum() < max(3, .45*near.sum()):
            return None
        positions = [pos[kept] for pos in positions]
        tracked = np.asarray(updated)
        positions.append(tracked)
        travel = (tracked-positions[0])/scale
        center = anchor + np.median(travel[near[ids]], axis=0)
        pitch = dst["row"]["pitch"]
        for name in DIGITS:
            xy = dst["row"]["handPose"][name][3]
            if xy is None:
                continue
            dist = np.linalg.norm(center-xy)/pitch
            if (name == digit and dist > .40) or (name != digit and dist < .30):
                return None
        centers.append(center)
    return positions, centers, near[ids], far[ids]


def edge_distance(shot, sticker, point, cv):
    contours = shot["contours"].get(sticker, [])
    if not contours or sticker not in shot["row"]["upper"]:
        return None
    xy = tuple(map(float, point))
    return max(cv.pointPolygonTest(ring, xy, True) for ring in contours) / shot["row"]["pitch"]


def interval_votes(path, digit, samples, stickers, onset, stroke, lead_contacts, registration, *, keep_pad_samples=False):
    track = track_samples(path, digit, samples, registration)
    if track is None:
        return []
    positions, centers, near, far = track
    anchor = path[0]["row"]
    if path[0]["row"]["frame"] > path[-1]["row"]["frame"]:
        path, positions, centers = path[::-1], positions[::-1], centers[::-1]
    start = int(stroke == 2 and path[0]["row"]["frame"] < onset)
    a, b = path[start]["row"], path[-1]["row"]
    # In a handoff the boundary interval can belong to the preceding finger.
    # The pre-frame may identify skin, but second-stroke motion must persist beyond onset.
    if b["frame"] < onset or (stroke == 2 and a["frame"] == onset and b["frame"] < onset+2):
        return []
    common = a["body"].keys() & b["body"].keys()
    if len(common) < 2:
        return []
    body = np.median([np.subtract(b["body"][k], a["body"][k]) for k in common], axis=0)
    pitch = (a["pitch"] + b["pitch"])/2
    delta = (positions[-1]-positions[start])/path[start]["scale"]
    tip_move = np.median(delta[near], axis=0)
    scatter = np.median(np.linalg.norm(delta[near]-tip_move, axis=1))/pitch
    motion = tip_move-body
    amplitude = np.linalg.norm(motion)/pitch
    if scatter > .09 or amplitude < .14:
        return []
    shortening = None
    if far.sum() >= 3:
        def extension(pos):
            vector = np.median(pos[near], axis=0) - np.median(pos[far], axis=0)
            return np.linalg.norm(vector/path[start]["scale"])
        shortening = float((extension(positions[start])-extension(positions[-1]))/pitch)
    from prestroke import curl_change
    linked = np.all([s["links"][digit] for s in path[start+1:]], axis=0)
    joint_curl = curl_change([p if ok else None for ok, p in zip(linked, a["handPose"][digit])],
                             [p if ok else None for ok, p in zip(linked, b["handPose"][digit])])
    observations = [s["row"]["frame"] for s in path if s["row"]["handPose"][digit][3] is None]
    votes = []
    for sticker in stickers:
        # A finger already seated at the end of stroke one may just be releasing.
        # Carry its identity across the handoff only with a new, independent observation.
        if stroke == 2 and a["frame"] == onset and sticker in lead_contacts.get(digit, []):
            if not any(s["row"]["tipSupport"][digit] == "references"
                       and sticker in s["row"]["tipContactStickers"][digit] for s in path[start+1:]):
                continue
        signed = [edge_distance(s, sticker, point, registration.cv) for s, point in zip(path, centers)]
        if any(gap is None or not -.35 <= gap <= .06 for gap in signed):
            continue
        layer = np.subtract(b["upper"][sticker], a["upper"][sticker])-body
        travel = np.linalg.norm(layer)
        if travel < .12*pitch:
            continue
        agreement = np.dot(motion, layer)/(travel*np.linalg.norm(motion))
        error = np.linalg.norm(motion-layer)/pitch
        if agreement < .85 or error > .20:
            continue
        endpoints = all(sticker in s["row"]["tipContactStickers"][digit] for s in (path[0], path[-1]))
        # A partly seen pad can support a release/engagement through measured deformation.
        # Keep that evidence separate from two directly observed contact endpoints.
        if not endpoints and max(abs(shortening or 0.), abs(joint_curl or 0.)) < .04:
            continue
        cost = float(error + .4*max(abs(g) for g in signed) + scatter + .1*(1-agreement))
        votes.append(dict(finger=digit, sticker=sticker, anchor=anchor["frame"], contactFrame=anchor["frame"],
                          frames=[a["frame"], b["frame"]], contextFrames=[path[0]["row"]["frame"], b["frame"]],
                          evidence="tracked-pad-contact" if endpoints and not observations else "inferred-pad-motion",
                          missingTipFrames=observations, padShortening=shortening, jointCurl=joint_curl, nearSamples=int(near.sum()),
                          outerSamples=int(far.sum()), cost=cost, rankCost=cost))
        if keep_pad_samples and (observations or endpoints):
            votes[-1]["padSamples"] = [points[near].round(3).tolist() for points in positions[start:]]
    return votes


def context_decision(window, directory, registration):
    """Use at most the last pre-frame and three adjacent frame intervals in either direction."""
    onset = window["frames"][0]["frame"]
    from prestroke import linked_joints
    lead = window["preFrames"][-1:]
    first = window["frames"][0]
    contiguous_lead = (lead and lead[0]["frame"] == onset-1 and
                       0 < first["ptsMs"]-lead[0]["ptsMs"] <= window["maxGapMs"])
    lead_contacts = lead[0]["tipContactStickers"] if contiguous_lead else {}
    history = deque(maxlen=4)
    votes = {}
    audit = Counter()
    for row in [*lead, *window["frames"]]:
        rgb, size = image(directory/f"{row['frame']:03}.png")
        if history:
            prev = history[-1]["row"]
            if row["frame"] != prev["frame"]+1 or not 0 < row["ptsMs"]-prev["ptsMs"] <= window["maxGapMs"]:
                history.clear()
        shot = dict(row=row, rgb=rgb, image=(rgb, size), pose=row["handPose"], verifyContacts=True,
                    scale=np.array(SIZE)/size, skin=tip_features(rgb)[:, :, 0],
                    fields=registration.fields(history[-1]["rgb"], rgb) if history else None,
                    contours={s: [np.asarray(r, np.float32) for r in rings if len(r) >= 3]
                              for s, rings in row.get("upperContours", {}).items()}, samples={})
        if history:
            shot["links"] = linked_joints(history[-1], shot, shot["fields"], registration)
        for digit in DIGITS:
            if row["tipSupport"][digit] == "references" and row["tipContactStickers"][digit]:
                audit["referenceContacts"] += 1
                samples = pad_samples(shot, digit, registration.cv)
                if samples is not None:
                    shot["samples"][digit] = samples
                    audit["distinctPads"] += 1
        history.append(shot)
        sequence = list(history)
        for i in range(len(sequence)-1):
            segment = sequence[i:]
            for path in (segment, segment[::-1]):
                origin = path[0]
                for digit, samples in origin["samples"].items():
                    candidates = interval_votes(path, digit, samples, origin["row"]["tipContactStickers"][digit],
                                                onset, window["stroke"], lead_contacts, registration,
                                                keep_pad_samples=window.get("cubeGeometrySource") == "rgb-sticker-tracks")
                    for candidate in candidates:
                        audit["supportedIntervals"] += 1
                        if digit not in votes or candidate["cost"] < votes[digit]["cost"]:
                            votes[digit] = candidate
    ranked = sorted(votes.values(), key=lambda v: v["cost"])
    ambiguous = len(ranked) > 1 and ranked[1]["cost"]-ranked[0]["cost"] <= .10
    winner = ranked[0] if ranked and not ambiguous else None
    return dict(candidate=winner["finger"] if winner else None,
                evidence=winner["evidence"] if winner else "ambiguous" if ambiguous else "unknown",
                alternatives=ranked, audit=dict(audit))
