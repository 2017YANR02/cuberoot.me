"""Review a missing contact observation using native RGB from before the turn."""
import cv2
import numpy as np

from finger_surfaces import native_tissue_motion, sample_surface
from joint_crops import load_rgb
from pad_track_contact import sticker_material
from review_layer import track
from synthetic_fingers import DIGITS, SIZE
from tip_references import tip_features


def connected_sites(mask, center, radius):
    """Sample one connected visible patch around a proposed native image point."""
    lo = np.maximum(0, np.floor(np.asarray(center)-radius).astype(int))
    hi = np.minimum(mask.shape[::-1], np.ceil(np.asarray(center)+radius).astype(int)+1)
    if np.any(lo >= hi):
        return np.empty((0, 2), np.float32)
    y, x = np.ogrid[lo[1]:hi[1], lo[0]:hi[0]]
    distance = (x-center[0])**2 + (y-center[1])**2
    local = mask[lo[1]:hi[1], lo[0]:hi[0]] & (distance <= radius**2)
    if not local.any():
        return np.empty((0, 2), np.float32)
    seed = np.unravel_index(np.where(local, distance, np.inf).argmin(), local.shape)
    if distance[seed] > (radius / 2)**2:
        return np.empty((0, 2), np.float32)
    _, labels = cv2.connectedComponents(local.astype(np.uint8))
    yy, xx = np.nonzero(labels == labels[seed])
    return np.float32(np.column_stack((xx+lo[0], yy+lo[1])))


def near_stickers(row, xy):
    near = set()
    for key, rings in row.get("upperContours", {}).items():
        if key not in row["upper"]:
            continue
        for ring in rings:
            if len(ring) >= 3:
                gap = cv2.pointPolygonTest(np.float32(ring), tuple(map(float, xy)), True)
                if -.25*row["pitch"] <= gap <= .06*row["pitch"]:
                    near.add(key)
                    break
    return near


def joint_path(rows, shots, digit, contact, audit):
    """Carry DIP and tip as separate skin patches; a later observation can veto drift."""
    joints = rows[0]["handPose"][digit]
    radius = np.clip(.21*rows[0]["pitch"], 2, 6)
    patches = [connected_sites(shots[0][2], joints[j], radius) for j in (2, 3)]
    audit.update(anchor=rows[0]["frame"], seedPixels=[len(p) for p in patches])
    if min(map(len, patches)) < 6:
        audit.update(status="joint-or-pad-off-visible-skin")
        return
    if np.linalg.norm(np.subtract(joints[2], joints[3])) <= 2*radius:
        audit["status"] = "unseparated-distal-joint-and-pad"
        return
    sites = np.concatenate(patches)
    pad = np.arange(len(sites)) >= len(patches[0])
    origins = sites.copy()
    positions = [sites]
    centers = []
    for i, row in enumerate(rows):
        if i:
            dst, valid = track(shots[i-1][1], shots[i][1], sites)
            valid &= sample_surface(shots[i][2].astype(np.uint8), dst, cv2.INTER_NEAREST) > 0
            valid &= np.abs(sample_surface(shots[i][0], dst).astype(float) -
                            sample_surface(shots[i-1][0], sites)).mean(1) < 17
            origins, sites, pad = origins[valid], dst[valid], pad[valid]
            if min(pad.sum(), (~pad).sum()) < 6:
                audit.update(status="joint-or-pad-track-lost", stoppedAt=row["frame"])
                return
            positions = [xy[valid] for xy in positions] + [sites]
        estimates = [np.asarray(joints[j])+np.median((sites-origins)[sel], axis=0)
                     for j, sel in ((2, ~pad), (3, pad))]
        centers.append(estimates[1])
        for j, estimate in zip((2, 3), estimates):
            measured = row["handPose"][digit][j]
            if measured is not None and np.linalg.norm(estimate-measured) > .28*row["pitch"]:
                audit.update(status="joint-observation-disagrees", stoppedAt=row["frame"],
                             joint="dip" if j == 2 else "tip", residualPx=round(float(np.linalg.norm(estimate-measured)), 2))
                return
    i = next(i for i, r in enumerate(rows) if r["frame"] == contact)
    a, b = rows[i:i+2]
    left, right = centers[i:i+2]
    shared = near_stickers(a, left) & near_stickers(b, right)
    audit.update(padCenters=[xy.round(2).tolist() for xy in (left, right)], sharedStickerEdges=sorted(shared))
    if not shared:
        audit["status"] = "no-common-contact-edge"
        return
    common = a["body"].keys() & b["body"].keys()
    if len(common) < 3:
        audit["status"] = "insufficient-body-reference"
        return
    shifts = np.float32([np.subtract(b["body"][k], a["body"][k]) for k in sorted(common)])
    body = np.median(shifts, axis=0)
    if np.max(np.linalg.norm(shifts-body, axis=1)) > .14*a["pitch"]:
        audit["status"] = "inconsistent-body-motion"
        return
    travel = right-left-body
    supports = []
    for k in sorted(shared):
        layer = np.subtract(b["upper"][k], a["upper"][k])-body
        norm = np.linalg.norm(layer)
        if (min(norm, np.linalg.norm(travel)) >= .14*a["pitch"] and
                np.dot(travel, layer) >= .90*np.linalg.norm(travel)*norm and
                np.linalg.norm(layer-travel) <= .15*a["pitch"]):
            supports.append(k)
    if not supports:
        audit["status"] = "sticker-motion-disagrees"
        return
    before, after = shots[i][0], shots[i+1][0]
    scale = np.asarray(SIZE)/before.shape[1::-1]
    start, end = [(xy[pad]+.5)*scale-.5 for xy in positions[i:i+2]]
    # Confirm motion on native sticker pixels too. A contour centroid can shift
    # when a finger uncovers an edge even if the sticker is stationary.
    witnessed = []
    for key in supports:
        center = np.float32(a["upper"][key])
        masks = []
        for row, rgb in ((a, before), (b, after)):
            mask = np.zeros(rgb.shape[:2], np.uint8)
            for ring in row["upperContours"][key]:
                if len(ring) >= 3:
                    cv2.fillPoly(mask, [np.rint(ring).astype(np.int32)], 1)
            masks.append(mask & sticker_material(rgb))
        points = connected_sites(masks[0].astype(bool), center, .38*a["pitch"])
        if len(points) < 6:
            continue
        targets, seen = track(shots[i][1], shots[i+1][1], points)
        seen &= sample_surface(masks[1], targets, cv2.INTER_NEAREST) > 0
        motion = targets-points
        error = np.linalg.norm(motion-(right-left), axis=1)
        agrees = seen & (error < .12*a["pitch"]) & (error < .5*np.linalg.norm(motion-body, axis=1))
        if agrees.sum() >= max(6, .6*len(points)):
            witnessed.append(key)
    if not witnessed:
        audit["status"] = "no-local-sticker-motion"
        return
    if native_tissue_motion(before, after, body, start, end) is None:
        audit["status"] = "unverified-native-tissue"
        return
    # A locally moving patch can also belong to the neighboring or supporting
    # finger. Require observations of all competing pads at contact, plus a
    # direct re-observation of our own pad after the pair.
    for r, center, shot in zip((a, b), (left, right), shots[i:i+2]):
        for rival in DIGITS:
            if rival == digit:
                continue
            other = r["handPose"][rival][3]
            if (other is None or np.linalg.norm(center-other) < .45*r["pitch"]
                    or len(connected_sites(shot[2], other, radius)) < 6):
                audit["status"] = "unseparated-fingers"
                return
    if rows[-1]["handPose"][digit][3] is None or rows[-1]["tipSupport"][digit] != "references":
        audit["status"] = "no-distal-reobservation"
        return
    audit["status"] = "supported"
    return dict(finger=digit, frames=[a["frame"], b["frame"]], anchor=rows[0]["frame"],
                contactFrame=a["frame"], evidence="joint-anchored-pad-motion", contactSticker=None,
                stickerRole="co-moving-reference", sticker=witnessed[0], sampleSize=list(SIZE),
                intervals=[dict(frames=[a["frame"],b["frame"]],start=start.round(3).tolist(),end=end.round(3).tolist())])


def review_joint_gap(window, folder):
    vote = window["strokeEvidence"]["withLeadAndCurl"]
    onset = window.get("turnOnset", {}).get("frames")
    if (vote["candidate"] or vote.get("alternatives") or vote["evidence"] != "unknown" or
            window.get("cubeGeometrySource") != "rgb-sticker-tracks" or window.get("stroke") != 1 or
            window.get("boundary") != "coarse" or not onset or onset[1] != onset[0]+1):
        return
    rows = {r["frame"]: r for r in window["preFrames"]+window["frames"]}
    a,b = onset
    if not all(f in rows for f in (a,b,b+1)) or window["turnOnset"].get("sourceExposureFrames"):
        return
    if any(r.get("status") in ("accepted", "ambiguous-pad-identity")
           for r in window.get("contactHypothesisAudit", [])):
        return
    results = {}
    window["jointContactGapAudit"] = dict(frames=onset, candidates=results)
    shots = {}
    supported = []
    for digit in DIGITS:
        audit = results[digit] = dict(status="no-pre-turn-distal-anchor")
        seeds = [f for f in range(a-3, a) if f in rows and rows[f]["tipSupport"][digit] == "references"
                 and all(p is not None for p in rows[f]["handPose"][digit][2:])]
        if not seeds:
            continue
        seq = list(range(seeds[-1], b+2))
        if any(f not in rows for f in seq) or any(not 0 < rows[y]["ptsMs"]-rows[x]["ptsMs"] <= window["maxGapMs"]
                                                  for x,y in zip(seq,seq[1:])):
            audit["status"] = "discontinuous-window"
            continue
        for f in seq:
            if f not in shots:
                rgb = load_rgb(folder/f"{f:03}.png")
                skin = (tip_features(rgb, preserve_edges=True)[:,:,0] > .45) & (sticker_material(rgb) == 0)
                shots[f] = (rgb, cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY), skin)
        if len({shots[f][0].shape for f in seq}) != 1:
            audit["status"] = "inconsistent-image-size"
            continue
        chain = joint_path([rows[f] for f in seq], [shots[f] for f in seq], digit, a, audit)
        if chain:
            supported.append(chain)
    if len(supported) == 1:
        winner = supported[0]
        vote.update(candidate=winner["finger"], evidence=winner["evidence"], alternatives=supported)
