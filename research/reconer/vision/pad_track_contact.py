"""Check a disputed pad at its observed load position using independent joint and distal-pad references."""

import argparse
import hashlib
from pathlib import Path

import cv2
import numpy as np

from knuckle_tracks import (
    OFFSETS,
    KnuckleReferences,
    calibration_data,
    contact_frames,
    displacements,
    track_pad,
)
from finger_surfaces import (
    PART_IDS,
    pad_view_descriptor,
    describe_chain,
    native_tissue_motion,
    sample_surface,
)
from synthetic_fingers import DIGITS, SIZE, image, paired_view, read
from joint_crops import load_rgb
from tip_references import tip_features

PAD_SIZE = tuple(v * 2 for v in SIZE)
PHASES = (0, 3, 4)


def calibrate_pads(manifests, annotations, directories, output):
    sequences, labels, centers, neighbors = [], [], [], []
    seated_images, seated_regions = [], []
    data = calibration_data(manifests, annotations, directories)
    for manifest, truth, directory in zip(manifests, annotations, directories, strict=True):
        by_id = {a["id"]: a for a in read(truth)}
        for w in read(manifest):
            a = by_id[w["id"]]
            role = DIGITS.index(a["driver"])
            folder = directory / paired_view(w)
            indices = {row["frame"]: i for i, row in enumerate(read(folder / "labels.json"))}
            contacts = {row["frame"]: row for row in read(folder / "contact.json")}
            neighbor = next(i for i, d in enumerate(DIGITS) if i != role and d[0] == DIGITS[role][0])
            seq, regions, partner = [], [], []
            with np.load(folder / "frontmost.npz") as bank:
                front, distal = bank["mask"], bank["distal"]
                # One extra pre-onset exposure allows a support pad to reappear late.
                f = a["onset"][0] - 1
                idx = indices[f]
                visible = (front[idx] == PART_IDS[neighbor]) & (distal[idx] == PART_IDS[neighbor])
                seated_regions.append(
                    cv2.resize(visible.astype(np.uint8), PAD_SIZE, interpolation=cv2.INTER_NEAREST_EXACT)
                )
                seated_images.append(
                    cv2.resize(load_rgb(folder / f"{f:03d}.png"), PAD_SIZE, interpolation=cv2.INTER_AREA)
                )
                for t in PHASES:
                    f = a["onset"][0] + OFFSETS[t]
                    rgb = load_rgb(folder / f"{f:03d}.png")
                    idx = indices[f]
                    y, x = np.indices(rgb.shape[:2])
                    cx, cy = contacts[f]["pixel"]
                    radius = 9 * rgb.shape[1] / PAD_SIZE[0]
                    if t == 3:
                        centers.append(
                            (np.array([cx, cy]) + 0.5) * PAD_SIZE / np.array(rgb.shape[1::-1]) - 0.5
                        )
                    if t in (0, 3):
                        visible = (front[idx] == PART_IDS[neighbor]) & (distal[idx] == PART_IDS[neighbor])
                        partner.append(
                            cv2.resize(
                                visible.astype(np.uint8), PAD_SIZE, interpolation=cv2.INTER_NEAREST_EXACT
                            )
                        )
                    near = (x - cx) ** 2 + (y - cy) ** 2 <= radius**2
                    pad = (front[idx] == PART_IDS[role]) & (distal[idx] == PART_IDS[role]) & near
                    seq.append(cv2.resize(rgb, PAD_SIZE, interpolation=cv2.INTER_AREA))
                    regions.append(
                        cv2.resize(
                            pad.astype(np.uint8),
                            PAD_SIZE,
                            interpolation=cv2.INTER_NEAREST_EXACT,
                        )
                    )
            sequences.append(seq)
            labels.append(regions)
            neighbors.append(partner)
    with output.open("xb") as stream:
        np.savez_compressed(
            stream,
            **data,
            padImages=sequences,
            padRegions=labels,
            padCenters=centers,
            neighborRegions=neighbors,
            seatedRegions=seated_regions,
            seatedImages=seated_images,
        )


def witness_roles(audit, prior, support):
    """Require measured approach by multiple cameras before testing a local contact hypothesis."""
    if support:
        leads = [v for v in audit["views"] if v["camera"] in audit["witnesses"]]
    else:
        leads = [
            v
            for v in audit["views"]
            if v["role"] != prior
            and DIGITS[v["role"] - 1][0] == DIGITS[prior - 1][0]
            and str(prior) in v["roleCosts"]
            and v["knuckles"][0]["following"] >= max(5, 0.65 * v["knuckles"][0]["samples"])
            and v["knuckles"][1]["following"] >= max(5, 0.5 * v["knuckles"][1]["samples"])
        ]
    return [role for role in range(1, 5) if sum(v["role"] == role for v in leads) >= 2]


def coordinates(shape):
    y, x = np.indices(shape, dtype=np.float32)
    return np.stack((x, y), axis=2)


def area_mask(reference, region, target, reg, center=None):
    warp, reverse = reg.fields(target, reference)
    xy = coordinates(region.shape) + warp
    cycle = np.linalg.norm(warp + cv2.remap(reverse, xy, None, cv2.INTER_LINEAR), axis=2)
    err = cv2.absdiff(cv2.remap(reference, xy, None, cv2.INTER_LINEAR), target).mean(2)
    valid = (
        (cv2.remap(region, xy, None, cv2.INTER_NEAREST) > 0)
        & (cycle < 1.35)
        & (err < 20)
        & (tip_features(target, preserve_edges=True)[:, :, 0] > 0.42)
    )

    seat = None
    if center is not None:
        yy, xx = np.nonzero(valid)
        if len(xx) >= 5:
            mapped = xy[yy, xx]
            close = np.argsort(np.linalg.norm(mapped - center, axis=1))[:5]
            seat = np.median(np.column_stack((xx[close], yy[close])) + center - mapped[close], axis=0)
    return valid, seat


def transport(points, first, last, reg):
    fw, bw = reg.fields(first, last)
    end = points + sample_surface(fw, points)
    cycle = np.linalg.norm(end + sample_surface(bw, end) - points, axis=1)
    error = np.abs(sample_surface(first, points).astype(float) - sample_surface(last, end)).mean(1)
    valid = ((end >= 0) & (end < np.array(PAD_SIZE) - 1)).all(1) & (cycle < 0.95) & (error < 17)
    return end, valid


def model_xy(points):
    return (points + 0.5) * SIZE / np.array(PAD_SIZE) - 0.5


def sticker_material(rgb):
    _, sat, val = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).transpose(2, 0, 1)
    skin = tip_features(rgb, preserve_edges=True)[:, :, 0]
    return (
        (sat > 178) & (val > 43) | (skin < 0.1) & (sat > 80) & (val > 50) | (sat < 38) & (val > 155)
    ).astype(np.uint8)


def layer_witness(fits, frames, points, motion, scale, radius):
    from review_layer import layer_geometry, project

    geom = layer_geometry(fits[frames[0]], fits[frames[1]])
    if not geom:
        return None
    native = (points + 0.5) * scale - 0.5
    ok = np.zeros(len(points), bool)
    for active, polygon, rigid, turn in geom[2]:
        if not active:
            continue
        distance = np.array([cv2.pointPolygonTest(polygon, tuple(map(float, pt)), True) for pt in native])
        tangent = (project(turn, native) - project(rigid, native)) / scale
        dot = (motion * tangent).sum(1)
        ok |= (
            (distance >= -0.23 * radius * scale.mean())
            & (np.linalg.norm(tangent, axis=1) > 0.035 * radius)
            & (dot > 0.65 * np.linalg.norm(tangent, axis=1) * np.linalg.norm(motion, axis=1))
        )
    return ok


def next_exposure(window, frame):
    rows = {r["frame"]: r for r in window["frames"]}
    exposures = window.get("turnOnset", {}).get("sourceExposureFrames")
    following = frame + 1 if exposures is None else next((f for f in exposures if f > frame), None)
    after = rows.get(following)
    if after and 0 < after["ptsMs"] - rows[frame]["ptsMs"] <= window["maxGapMs"]:
        return after
    return None


def extended_frames(window, seq, count):
    frames = list(seq)
    for _ in range(count):
        following = next_exposure(window, frames[-1])
        if not following:
            break
        frames.append(following["frame"])
    return frames


def observed_layer_witness(rows, points, motion, scale, radius, body_shift):
    """Check the local sticker contour and a second tracked center when the 3D pose is missing."""
    left, right = rows
    if not left.get("upperContours") or not left.get("upper") or not right.get("upper"):
        return None
    body = left.get("body", {}).keys() & right.get("body", {}).keys()
    if len(body) < 3:
        return None
    shifts = np.array([np.subtract(right["body"][k], left["body"][k]) / scale for k in sorted(body)])
    if (np.linalg.norm(shifts - body_shift, axis=1) < 0.06 * radius).sum() < max(3, 0.65 * len(shifts)):
        return None
    native = (points + 0.5) * scale - 0.5

    def aligned(delta):
        length = np.linalg.norm(delta)
        return (
            (length > 0.05 * radius)
            & ((motion * delta).sum(1) > 0.8 * length * np.linalg.norm(motion, axis=1))
            & (np.linalg.norm(motion - delta, axis=1) < max(1.0, 0.55 * length))
        )

    centers = []
    for key in sorted(left["upper"].keys() & right["upper"].keys()):
        start = np.asarray(left["upper"][key])
        delta = (np.asarray(right["upper"][key]) - start) / scale - body_shift
        agrees = aligned(delta) & (np.linalg.norm((native - start) / scale, axis=1) < 1.65 * radius)
        if not agrees.any():
            continue
        inside = np.zeros(len(points), bool)
        for ring in left["upperContours"].get(key, []):
            polygon = np.float32(ring)
            if len(polygon) >= 3:
                inside |= np.array(
                    [cv2.pointPolygonTest(polygon, tuple(map(float, pt)), False) >= 0 for pt in native]
                )
        centers.append((agrees, inside))
    if len(centers) < 2:
        return None
    return (np.sum([a for a, _ in centers], axis=0) >= 2) & np.any([a & b for a, b in centers], axis=0)


def sticker_load(w, seq, native, start, middle, end, check):
    """Recheck the first moving exposure from the native pad back to the seated exposure."""
    from review_layer import layer_geometry, observed_layer_motion, supported_start, track

    packet = w.get("_reviewFits", {})
    if not all(f in packet for f in seq[2:6]):
        return None
    fits = [packet[f] for f in seq[2:6]]
    geom = layer_geometry(fits[2], fits[3])
    if geom is None:
        return None
    images = native[2:6]
    scene = observed_layer_motion(images, geom[2])
    if scene is None:
        return None
    corners = supported_start(images, fits, geom, scene=scene)
    if not corners:
        return None

    scale = np.array(images[0].shape[1::-1]) / PAD_SIZE
    start, middle, end = [((xy + 0.5) * scale - 0.5).astype(np.float32) for xy in (start, middle, end)]
    gray = [cv2.cvtColor(im, cv2.COLOR_RGB2GRAY) for im in images]
    pre, quiet = track(gray[1], gray[0], start)
    moving, first = track(gray[1], gray[2], start)
    finish, last = track(gray[2], gray[3], moving)
    direct, span = track(gray[1], gray[3], start)
    stationary = scene[-2][0]
    tol = float(scale.mean())
    good = (
        quiet
        & first
        & last
        & span
        & (np.linalg.norm(pre @ stationary[:, :2].T + stationary[:, 2] - start, axis=1) < 0.75 * tol)
        & (np.linalg.norm(direct - finish, axis=1) < tol)
        & (np.linalg.norm(moving - middle, axis=1) < 1.5 * tol)
        & (np.linalg.norm(finish - end, axis=1) < 1.5 * tol)
    )
    patch = (np.asarray(check["stickerPath"]) + 0.5) * (2 * scale) - 0.5
    # The local patch also has to have been at rest before onset. The global
    # layer corners alone cannot distinguish a support fingertip from a driver.
    px = np.float32(patch[0])
    prev, ok = track(gray[1], gray[0], px)
    resting = ok & (np.linalg.norm(prev @ stationary[:, :2].T + stationary[:, 2] - px, axis=1) < 0.75 * tol)
    if resting.sum() < max(5, 0.65 * len(px)):
        return None
    for measured, sticker_step in zip((moving - start, finish - moving), np.diff(patch[:, resting], axis=0)):
        local = np.median(sticker_step, axis=0)
        good &= np.linalg.norm(measured - local, axis=1) < max(tol, 0.5 * np.linalg.norm(local))
    if good.sum() < max(6, 0.6 * len(start)):
        return None
    back = cv2.invertAffineTransform(scene[-2][1])
    origin = moving[good] @ back[:, :2].T + back[:, 2]

    def to_model(xy):
        return (xy + 0.5) * SIZE / np.array(images[0].shape[1::-1]) - 0.5

    photo = native_tissue_motion(
        images[2],
        images[1],
        (origin - moving[good])[:, None, :],
        to_model(moving[good]),
        to_model(start[good]),
    )
    if photo is None:
        return None
    check["stickerLoad"] = dict(
        frames=seq[2:6],
        restingStickerPoints=int(resting.sum()),
        linkedPadPoints=int(good.sum()),
        reversePadMotion=photo,
        **corners,
    )
    return good


def resting_neighbor_core(pads, masks, seated_votes, views, check):
    """Find contiguous support tissue that stays planted while the nearby pad approaches."""
    core = (masks[0] >= 3) & (masks[1] >= 3) & (seated_votes >= 3)
    prior = int((masks[0] >= 3).sum())
    if core.sum() < 3 or prior < max(12, 2 * core.sum()):
        return None
    shift = 2 * np.median([v["body"] for v in views], axis=0)
    if np.linalg.norm(shift) > 0.4:
        return None
    yy, xx = np.nonzero(core)
    end = np.float32(np.c_[xx, yy])
    early = np.float32(end - shift)
    active_shift = 2 * np.median(np.subtract(check["approach"]["end"], check["approach"]["start"]), axis=0)
    color = sample_surface(pads[3], end).astype(float)
    fixed = np.abs(sample_surface(pads[0], early) - color).mean(1)
    moving = np.abs(sample_surface(pads[0], np.float32(end - active_shift)) - color).mean(1)
    ok = (fixed < 8) & (moving - fixed > 2)
    for im in pads[1:3]:
        ok &= np.abs(sample_surface(im, end) - color).mean(1) < 6
    core[yy, xx] = ok
    count, labels, stats, _ = cv2.connectedComponentsWithStats(core.astype(np.uint8))
    if count < 2:
        return None
    component = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    ok = labels[yy, xx] == component
    if ok.sum() < 3:
        return None
    check["stationaryNeighborCore"] = dict(priorPixels=prior, visiblePixels=int(ok.sum()))
    return early[ok], end[ok]


def adjacent_sticker_motion(images, fits, frames, positions, scale, keep):
    """Check a local patch against neighboring layer corners registered from the next stable pose."""
    from review_layer import delayed_layer_start

    if len(images) != 5 or not fits or any(f not in fits for f in frames):
        return None
    evidence = delayed_layer_start(images, [fits[f] for f in frames])
    if evidence is None:
        return None
    witness, scene, geom, prior_body = evidence
    return neighboring_patch(
        images, positions, scale, keep, witness, scene, geom, prior_body, corner_phase=2
    )


def neighboring_patch(images, positions, scale, keep, witness, scene, geom, prior_body, corner_phase):
    from review_layer import track

    pitch, corners, _, use, _, _, paths = scene
    local = [(p[keep] + 0.5) * scale - 0.5 for p in positions]
    # Exclude corners of the query patch itself. Use separate sticker surfaces,
    # not support skin, to predict movement at the partly obscured contact.
    distance = np.linalg.norm(corners[:, None] - local[corner_phase], axis=2).min(1)
    close = use & (distance > 0.20 * pitch) & (distance < 1.6 * pitch)
    membership = np.full(len(corners), -1)
    for i, (turns, poly, _, _) in enumerate(geom[2]):
        if turns:
            inside = [cv2.pointPolygonTest(poly, tuple(pt), False) >= 0 for pt in corners]
            membership[inside] = i
    close &= membership >= 0
    if close.sum() < 5:
        return None
    agreed = close.copy()
    for src, dst in paths[:2]:
        matrix, inliers = cv2.estimateAffinePartial2D(
            src[close],
            dst[close],
            method=cv2.RANSAC,
            ransacReprojThreshold=max(0.65, 0.06 * pitch),
        )
        if matrix is None:
            return None
        agreed[close] &= inliers.ravel().astype(bool)
    if agreed.sum() < max(5, 0.65 * close.sum()) or len(set(membership[agreed])) < 2:
        return None
    if cv2.contourArea(cv2.convexHull(corners[agreed])) < 0.12 * pitch**2:
        return None
    gray = [cv2.cvtColor(im, cv2.COLOR_RGB2GRAY) for im in images[:2]]
    previous, seen = track(gray[1], gray[0], np.float32(local[0]))
    resting = np.linalg.norm(previous @ prior_body[:, :2].T + prior_body[:, 2] - local[0], axis=1)
    supported = seen & (resting < 0.045 * pitch)
    supported &= sample_surface(sticker_material(images[0]), previous, cv2.INTER_NEAREST) > 0
    resting_points = int(supported.sum())
    if resting_points < max(5, 0.6 * len(supported)):
        return None
    for (src, dst), a, b, body in zip(paths, local, local[1:], scene[-2]):
        matrix, _ = cv2.estimateAffinePartial2D(src[agreed], dst[agreed], method=cv2.LMEDS)
        if matrix is None:
            return None
        predicted = a @ matrix[:, :2].T + matrix[:, 2]
        rigid = a @ body[:, :2].T + body[:, 2]
        error = np.linalg.norm(predicted - b, axis=1)
        supported &= (error < 0.075 * pitch) & (error < 0.55 * np.linalg.norm(b - rigid, axis=1))
    result = np.zeros(len(keep), bool)
    result[keep] = supported
    return result, dict(
        **witness,
        restingStickerPoints=resting_points,
        neighborCorners=int(agreed.sum()),
        neighborStickers=len(set(membership[agreed])),
    )


def covered_contact_patch(native, fits, frames, positions, scale, keep):
    """Use independently observed turning corners when the pad covers the calibrated seat."""
    from review_layer import layer_geometry, observed_layer_motion, supported_start

    if not fits or any(f not in fits for f in frames):
        return None
    rows = [fits[f] for f in frames]
    geom = layer_geometry(*rows[2:])
    if geom is None:
        return None
    scene = observed_layer_motion(native, geom[2], stationary=True)
    if scene is None:
        return None
    witness = supported_start(native, rows, geom, scene=scene)
    if not witness:
        return None
    moving = (*scene[:-2], scene[-2][1:], scene[-1][1:])
    return neighboring_patch(native, positions, scale, keep, witness, moving, geom, scene[-2][0], 1)


def settled_layer_patch(pads, frames, fits, points, incoming, reg, radius, scale):
    """Carry the same material past a layer reassignment and require two agreeing turn fits."""
    from review_layer import layer_geometry

    if len(pads) < 8 or any(f not in fits for f in frames):
        return None
    geoms = [layer_geometry(fits[a], fits[b]) for a, b in zip(frames, frames[1:])]
    if any(g is None for g in geoms):
        return None
    previous, first, second = geoms
    if previous[0] == first[0] or first[0] != second[0] or first[1] * second[1] <= 0:
        return None
    keep = np.ones(len(points), bool)
    for j, a, b in zip((5, 6), frames[1:], frames[2:]):
        other, seen = transport(points, pads[j], pads[j + 1], reg)
        body = displacements(cv2.resize(pads[j], SIZE), cv2.resize(pads[j + 1], SIZE), reg)
        if body is None:
            return None
        travel = other - points - 2 * body[2]
        keep &= seen & (sample_surface(sticker_material(pads[j + 1]), other, cv2.INTER_NEAREST) > 0)
        keep &= layer_witness(fits, (a, b), points, travel, scale, radius)
        keep &= (travel * incoming).sum(1) > 0.70 * np.linalg.norm(travel, axis=1) * np.linalg.norm(incoming, axis=1)
        incoming, points = travel, other
    return keep


def neighbor_turn_at_edge(images, fit, positions, valid, scale, radius, *, use_corners=False):
    """Predict both measured edge displacements from stickers outside the contact patch."""
    from review_layer import rotating_sticker_field, track

    native = [np.float32((xy[valid] + 0.5) * scale - 0.5) for xy in positions]
    exclude = np.zeros(images[1].shape[:2], np.uint8)
    x, y = np.rint(native[0]).astype(int).T
    exclude[y, x] = 1
    exclude = cv2.dilate(exclude, np.ones((5, 5), np.uint8))
    field = rotating_sticker_field(images, fit, exclude, use_corners=use_corners)
    if field is None:
        return None
    transforms, summary = field
    gray = [cv2.cvtColor(im, cv2.COLOR_RGB2GRAY) for im in images[:2]]
    pre, seen = track(gray[1], gray[0], native[0])
    tol = radius * scale.mean()
    seen &= np.linalg.norm(pre - native[0], axis=1) < .045 * tol
    for a, b, transform in zip(native, native[1:], transforms):
        predicted = a @ transform[:, :2].T + transform[:, 2]
        seen &= np.linalg.norm(b - predicted, axis=1) < np.minimum(.07 * tol, .50 * np.linalg.norm(b - a, axis=1))
    ok = np.zeros(len(valid), bool)
    ok[valid] = seen
    return ok, summary


def moving_sticker(
    pads,
    positions,
    seats,
    radius,
    scale,
    fits,
    frame_ids,
    require_direction,
    reg,
    check,
    layer_rows=None,
    native=None,
):
    """Locate the seat and register a connected co-moving patch on the visible layer."""
    turn_frames = frame_ids[4:6]
    start, middle, end = positions
    color = sticker_material(pads[3])
    y, x = np.nonzero(color)
    sticker = np.float32(np.column_stack((x, y)))
    center = np.median(start, axis=0)
    check["status"] = "unconfirmed-contact-position"
    if len(seats) < 2:
        return
    seats = np.array(seats)
    seat = np.median(seats, axis=0)
    close = np.linalg.norm(seats - seat, axis=1) < 0.25 * radius
    if close.sum() < max(2, 0.6 * len(seats)):
        return
    seat = np.median(seats[close], axis=0)
    if np.linalg.norm(center - seat) > 0.40 * radius:
        return
    check.update(seat=model_xy(seat).tolist(), seatViews=int(close.sum()))
    distances = np.linalg.norm(sticker - center, axis=1)
    sticker = sticker[distances < 0.68 * radius]
    check.update(status="no-local-sticker", nearbyStickerSamples=len(sticker))
    if len(sticker) < 6:
        return
    sm, v1 = transport(sticker, pads[3], pads[4], reg)
    se, v2 = transport(sm, pads[4], pads[5], reg)
    # Use the cube translation measured on the standard analysis grid.
    q1 = displacements(cv2.resize(pads[3], SIZE), cv2.resize(pads[4], SIZE), reg)
    q2 = displacements(cv2.resize(pads[4], SIZE), cv2.resize(pads[5], SIZE), reg)
    if q1 is None or q2 is None:
        return
    shift1, shift2 = 2 * q1[2], 2 * q2[2]
    step1, step2 = middle - start - shift1, end - middle - shift2
    first, follow = np.median(step1, axis=0), np.median(step2, axis=0)
    s1, s2 = sm - sticker - shift1, se - sm - shift2
    # A skin/sticker boundary can drag optical flow across materials. Verify interior
    # sticker pixels by their own RGB residual against an independently body-fixed patch.
    keep = v1 & v2
    seated = None
    for xy, after, src, dst, shift in (
        (sticker, sm, pads[3], pads[4], shift1),
        (sm, se, pads[4], pads[5], shift2),
    ):
        rgb = sample_surface(src, xy).astype(float)
        fixed = np.abs(sample_surface(dst, xy + shift) - rgb).mean(1)
        moved = np.abs(sample_surface(dst, after) - rgb).mean(1)
        src_sat = cv2.cvtColor(src, cv2.COLOR_RGB2HSV)[:, :, 1]
        dst_sat = cv2.cvtColor(dst, cv2.COLOR_RGB2HSV)[:, :, 1]
        sat_change = np.abs(sample_surface(src_sat, xy).astype(float) - sample_surface(dst_sat, after))
        start_sat = sample_surface(cv2.cvtColor(pads[3], cv2.COLOR_RGB2HSV)[:, :, 1], sticker).astype(float)
        cumulative = np.abs(start_sat - sample_surface(dst_sat, after))
        keep &= (
            (fixed - moved > 1)
            & (sat_change < 36)
            & (cumulative < 36)
            & (sample_surface(sticker_material(dst), after, cv2.INTER_NEAREST) > 0)
        )
        if seated is None:
            seated = keep.copy() & (np.linalg.norm(sticker - seat, axis=1) < 0.32 * radius)
    seat_mask = (
        seated
        & ((s1 * first).sum(1) > 0.65 * np.linalg.norm(s1, axis=1) * np.linalg.norm(first))
        & (np.linalg.norm(s1 - first, axis=1) < max(1.0, 0.70 * np.linalg.norm(first)))
    )
    seat_xy = sticker[seat_mask]
    check.update(status="no-visible-contact-edge", seatEdgeSamples=len(seat_xy))
    covered = len(seat_xy) < 4
    recovery = check.get("source") == "role-swapped-contact"
    if covered and not (recovery and native is not None and len(native) >= 6):
        return
    check["seatEdge"] = model_xy(seat_xy).round(3).tolist()
    for observed, expected in ((s1, first), (s2, follow)):
        keep &= (observed * expected).sum(1) > 0.70 * np.linalg.norm(observed, axis=1) * np.linalg.norm(
            expected
        )
        keep &= np.linalg.norm(observed - expected, axis=1) < max(0.75, 0.60 * np.linalg.norm(expected))
    projected = layer_witness(fits, turn_frames, sm, s2, scale, radius) if fits else None
    direction = projected
    if direction is None and layer_rows is not None:
        direction = observed_layer_witness(layer_rows, sm, s2, scale, radius, shift2)
        if direction is not None:
            check["layerDirectionSource"] = "tracked-sticker-centers"
    if direction is None and len(pads) > 6 and fits:
        # Some pose fits settle one exposure after the pad starts moving. Transport the
        # same colored patch into that interval before using the later turn tangent.
        later = frame_ids[5:7]
        q3 = displacements(cv2.resize(pads[5], SIZE), cv2.resize(pads[6], SIZE), reg)
        if q3 is not None and all(f in fits for f in later):
            nxt, valid = transport(se, pads[5], pads[6], reg)
            motion = nxt - se - 2 * q3[2]
            direction = layer_witness(fits, later, se, motion, scale, radius)
            if direction is not None:
                same_material = sample_surface(sticker_material(pads[6]), nxt, cv2.INTER_NEAREST) > 0
                direction &= (
                    valid
                    & same_material
                    & (
                        (motion * s2).sum(1)
                        > 0.65 * np.linalg.norm(motion, axis=1) * np.linalg.norm(s2, axis=1)
                    )
                )
                check.update(layerDirectionSource="next-exposure-layer", directionFrames=later)
    if (
        native is not None
        and len(native) >= 7
        and projected is None
        and keep.sum() >= 5
        and (direction is None or not (direction & keep).any())
    ):
        frames = frame_ids[2:7]
        adjacent = adjacent_sticker_motion(native[2:7], fits, frames, (sticker, sm, se), scale, keep)
        if adjacent is not None and adjacent[0].any():
            direction, check["adjacentMotion"] = adjacent
            check["layerDirectionSource"] = "backtracked-adjacent-stickers"
    if covered:
        # The visible rim may belong to a neighboring sticker. It can establish layer
        # motion, but cannot name the hidden sticker. Require pad tissue at the seat.
        near = np.linalg.norm(sticker - seat, axis=1) < 0.50 * radius
        if (np.linalg.norm(start - seat, axis=1) < 0.25 * radius).sum() < 6 or (keep & near).sum() < 5:
            return
        frames = frame_ids[2:6]
        evidence = covered_contact_patch(native[2:6], fits, frames, (sticker, sm, se), scale, keep & near)
        if evidence is None or evidence[0].sum() < 5:
            return
        direction, check["adjacentMotion"] = evidence
        check["layerDirectionSource"] = "adjacent-stickers-at-covered-seat"
    elif recovery and projected is not None and not (keep & projected).any() and keep.sum() >= 5:
        frames = frame_ids[4:8]
        settled = settled_layer_patch(pads, frames, fits, se, s2, reg, radius, scale)
        if settled is not None:
            # A patch can lose individual pixels to occlusion after onset. Require
            # the same connected patch at onset and surviving edge points on it.
            patch = np.zeros_like(color)
            x, y = sticker.astype(int).T
            patch[y[keep], x[keep]] = 1
            _, labels = cv2.connectedComponents(patch)
            ids = labels[y, x]
            supported = []
            for label in np.unique(ids[settled & seat_mask & keep]):
                component = ids == label
                seen = component & settled
                if seen.sum() >= max(5, 0.40 * component.sum()) and (seen & seat_mask).sum() >= 3:
                    supported.append(component)
            if len(supported) == 1:
                direction = supported[0]
                check.update(
                    layerDirectionSource="settled-turn-layer",
                    directionFrames=frames[1:],
                    survivingStickerPoints=int((direction & settled).sum()),
                )
    if (recovery and not covered and native is not None and fits and frame_ids[3] in fits
            and (keep & seat_mask).sum() >= 5 and (direction is None or (direction & keep).sum() < 5)):
        # Try the original similarity fit first when there is no directional support.
        # A tilted face can also foreshorten a turn. Verify the local displacement
        # against independently tracked corners outside the contact patch.
        fits_to_try = (False, True) if direction is None or not (direction & keep).any() else (True,)
        for use_corners in fits_to_try:
            field = neighbor_turn_at_edge(native[2:6], fits[frame_ids[3]], (sticker, sm, se),
                                          keep & seat_mask, scale, radius, use_corners=use_corners)
            if field is not None and field[0].sum() >= 5:
                direction, check["adjacentMotion"] = field
                check["layerDirectionSource"] = "neighbor-sticker-corners" if use_corners else "measured-neighbor-rotation"
                break
    if require_direction and direction is None:
        check.update(status="missing-local-layer-pose")
        return
    if direction is not None:
        keep &= direction
        if direction is projected and projected is not None and layer_rows is not None:
            check["layerDirectionSource"] = "projected-turn-layer"
    # Keep a connected visible patch, so isolated boundary pixels cannot combine into a vote.
    patch = np.zeros(color.shape, np.uint8)
    px, py = sticker[keep].astype(int).T
    patch[py, px] = 1
    total, components, stats, _ = cv2.connectedComponentsWithStats(patch)
    if total > 1:
        cluster = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        px, py = sticker.astype(int).T
        keep &= components[py, px] == cluster
    check.update(
        status="sticker-motion-unconfirmed",
        stickerSupport=int(keep.sum()),
        projectedLayer=projected is not None,
    )
    if keep.sum() < 5:
        return
    check["stickerPath"] = [model_xy(x[keep]).round(3).tolist() for x in (sticker, sm, se)]
    check["stickerCenter"] = model_xy(np.median(sticker[keep], axis=0)).tolist()
    return seat, shift1, shift2, step1, step2, first, follow


def same_contact_track(first, second):
    """Compare the visible finger and sticker samples at the same stages of a push."""
    first_audit, first_vote = first
    second_audit, second_vote = second
    if first_audit["frames"] != second_audit["frames"]:
        return False

    def phases(audit, vote):
        onset, follow = vote["alternatives"][0]["intervals"]
        return [audit["approach"]["start"], onset["start"], onset["end"], follow["end"], *audit["stickerPath"]]

    for a, b in zip(phases(first_audit, first_vote), phases(second_audit, second_vote), strict=True):
        distance = np.linalg.norm(np.asarray(a)[:, None] - np.asarray(b), axis=2)
        if max(np.median(distance.min(0)), np.median(distance.min(1))) > 1.5:
            return False
    return True


class PadTrackReferences(KnuckleReferences):
    def __init__(self, path):
        super().__init__(path)
        self.contact_hypotheses = None
        self.fallback_contact_hypotheses = None
        self.neighbor_references = None
        with np.load(path, allow_pickle=False) as bank:
            self.seated_images = bank["seatedImages"] if "seatedImages" in bank else None
            self.seated_regions = bank["seatedRegions"] if "seatedRegions" in bank else None
            self.neighbor_regions = bank["neighborRegions"] if "neighborRegions" in bank else None
            self.pad_images, self.pad_regions, self.centers = (
                bank[k] for k in ("padImages", "padRegions", "padCenters")
            )

    def review_pad(self, w, folder, reg):
        audit = w.get("knuckleTrackAudit", {})
        vote = w["strokeEvidence"]["withLeadAndCurl"]
        if not audit and vote["candidate"] is None:
            self.discover_contact(w, folder, reg)
            return
        if not audit or audit.get("decision") == "reidentified" or not vote["alternatives"]:
            return
        support = audit.get("decision") == "stationary-opposite-support"
        if (vote["candidate"] is None) != support:
            return
        old = vote["alternatives"][0]
        prior = DIGITS.index(old["finger"]) + 1
        roles = witness_roles(audit, prior, support)
        if len(roles) != 1:
            return
        role = roles[0]
        self.review_sequence(w, folder, reg, audit["frames"], old, role, support)

    def discover_contact(self, w, folder, reg):
        # The distal pad can disappear before the original surface detector seeds a track.
        # Start from joint motion only when an observed turn supplies a continuous window.
        if w.get("boundary") != "coarse" or w.get("cubeGeometrySource") != "rgb-sticker-tracks":
            return
        onset = w.get("turnOnset", {}).get("frames")
        check = w["padTrackAudit"] = dict(status="missing-turn-onset")
        if not onset or onset[1] != onset[0] + 1:
            return
        seq = contact_frames(w)
        rows = {row["frame"]: row for row in w["preFrames"] + w["frames"]}
        check.update(frames=seq, status="incomplete-contact-window")
        stroke_frames = {row["frame"] for row in w["frames"]}
        if (
            not seq or not stroke_frames.issuperset(seq[3:])
            or any(f not in rows for f in seq)
            or any(not 0 < rows[b]["ptsMs"] - rows[a]["ptsMs"] <= w["maxGapMs"] for a, b in zip(seq, seq[1:]))
        ):
            return
        self.review_sequence(w, folder, reg, seq, None, None, False)

        if self.contact_hypotheses is not None and w["strokeEvidence"]["withLeadAndCurl"]["candidate"] is None:
            last_bank = self.contact_hypotheses
            pending = last_bank.review_hypotheses(w, folder, reg, seq)
            fallback = self.fallback_contact_hypotheses
            attempt = 0
            while fallback is not None and w["strokeEvidence"]["withLeadAndCurl"]["candidate"] is None:
                trials = w.get("contactHypothesisAudit", [])
                if pending is not None:
                    self.recheck_identity(w, folder, reg, seq, pending, fallback)
                    break
                if any(r["status"] in ("accepted", "ambiguous-pad-identity") for r in trials):
                    break
                # A new placement may reveal the missing surface. An existing
                # competition between identities must survive a change of calibration.
                if attempt == 0:
                    w["initialContactHypotheses"] = trials
                else:
                    w.setdefault("priorFallbackContactHypotheses", []).append(trials)
                w.pop("contactHypothesisAudit", None)
                pending = fallback.review_hypotheses(w, folder, reg, seq)
                if "contactHypothesisAudit" in w:
                    last_bank = fallback
                else:
                    w["contactHypothesisAudit"] = trials
                attempt += 1
                fallback = fallback.fallback_contact_hypotheses

            # Revisit a missing tissue measurement only after all normal placements.
            # An already competing identity must not be decided by a larger patch.
            trials = w.get("contactHypothesisAudit", [])
            statuses = {row["status"] for row in trials}
            if (w["strokeEvidence"]["withLeadAndCurl"]["candidate"] is None
                    and statuses.intersection({"unverified-native-tissue", "tissue-track-lost"})
                    and not statuses.intersection({"accepted", "ambiguous-pad-identity"})):
                w["beforeTextureReview"] = trials
                last_bank.review_hypotheses(w, folder, reg, seq, texture_review=True)

    def recheck_identity(self, window, folder, reg, seq, pending, bank):
        """Resolve one measured contact only if independent placements identify the same tissue."""
        original, _ = pending
        digit = original["finger"]
        own, rival = np.asarray(original["identity"]["coverage"]).transpose(2, 0, 1)
        if (np.any((rival >= .5) & (rival - own > .3))
                or min(original["identity"]["phaseVotes"]) < 1 or not original.get("neighborPad")):
            return
        confirmations = []
        while bank is not None:
            trial = dict(window, strokeEvidence={"withLeadAndCurl": dict(window["strokeEvidence"]["withLeadAndCurl"])})
            trial.pop("contactHypothesisAudit", None)
            bank.review_hypotheses(trial, folder, reg, seq)
            bank = bank.fallback_contact_hypotheses
            if any(row["finger"] != digit and row["status"] in ("accepted", "ambiguous-pad-identity")
                   for row in trial.get("contactHypothesisAudit", [])):
                return
            vote = trial["strokeEvidence"]["withLeadAndCurl"]
            if vote["candidate"] != digit:
                continue
            audit = trial["padTrackAudit"]
            if not audit.get("neighborPad") or not same_contact_track(pending, (audit, vote)):
                return
            cameras = set(audit["identity"]["cameras"])
            confirmations.append((cameras, trial))
        for i, (cameras, result) in enumerate(confirmations):
            for other, _ in confirmations[i+1:]:
                if cameras.isdisjoint(other):
                    audit = result["padTrackAudit"]
                    audit["corroboratingCameraSets"] = [sorted(cameras), sorted(other)]
                    window["padTrackAudit"] = audit
                    window["initialAmbiguousContact"] = window["contactHypothesisAudit"]
                    window["contactHypothesisAudit"] = result["contactHypothesisAudit"]
                    window["strokeEvidence"]["withLeadAndCurl"] = result["strokeEvidence"]["withLeadAndCurl"]
                    return

    def review_hypotheses(self, window, folder, reg, seq, *, texture_review=False):
        # Test all four fingers against the same images. A short-lived pad can still be identified
        # by its approach and contact if swapping index and middle fails to explain the same pixels.
        frame_ids = extended_frames(window, seq, 2)
        native = [load_rgb(folder / f"{f:03d}.png") for f in frame_ids]
        if window["group"] in self.groups or any(
            hashlib.sha256(im).hexdigest() in self.hashes for im in native
        ):
            raise ValueError("Contact hypothesis calibration overlaps evaluation")
        if any(im.shape != native[0].shape for im in native):
            return
        pads = [cv2.resize(im, PAD_SIZE, interpolation=cv2.INTER_AREA) for im in native]
        query = cv2.resize(native[0], SIZE, interpolation=cv2.INTER_AREA)
        distance = ((self.descriptors - pad_view_descriptor(query)) ** 2).mean(1)
        if distance.min() > 0.04:
            return
        # One reference per role and camera. Repeated takes cannot contribute additional votes.
        cameras = sorted(set(self.cameras), key=lambda c: (distance[self.cameras == c].min(), c))[:6]
        references = []
        for camera in cameras:
            indices = np.flatnonzero(self.cameras == camera)
            by_role = {}
            for i in indices[np.argsort(distance[indices], kind="stable")]:
                by_role.setdefault(int(self.drivers[i]), i)
            if len(by_role) == len(DIGITS):
                references.append((camera, by_role))
        if len(references) < 2:
            return
        trials, viable = [], []
        for role, digit in enumerate(DIGITS, 1):
            rival = next(i for i, d in enumerate(DIGITS, 1) if d[0] == digit[0] and i != role)
            views = [dict(camera=str(c), reference=ids[role], rival=ids[rival]) for c, ids in references]
            original = window["strokeEvidence"]["withLeadAndCurl"]
            trial = dict(window, strokeEvidence={"withLeadAndCurl": dict(original)})
            audit = dict(source="role-swapped-contact", finger=digit, frames=seq)
            if texture_review:
                audit["textureReview"] = True
            self.review_witnesses(trial, seq, None, role, False, native, pads, reg, audit, views)
            if audit["status"] == "accepted":
                clear = self.clear_neighbor_pad(views, pads, reg, audit)
                registration = audit.get("rgbPadRegistration", {})
                extended = registration.get("extendedFingerViews", [])
                # If support tissue disappears, an extended moving distal segment can
                # still be identified by its entire visible trajectory and a resting rival PIP.
                missing_support = not clear and "neighborPad" not in audit
                if clear or (missing_support and len(extended) >= 2):
                    vote = trial["strokeEvidence"]["withLeadAndCurl"]
                    identity = self.contact_identity(views, pads, reg, audit, vote["alternatives"][0])
                    own, rival = np.asarray(identity["coverage"]).transpose(2, 0, 1)
                    supported = (own >= .5) & (own - rival > .3)
                    if not clear:
                        visible = [c for c, strong in zip(identity["cameras"], supported.all(1))
                                   if strong and c in extended]
                        identity.update(confirmed=identity["confirmed"] and len(visible) >= 2,
                                        visibleSegmentViews=visible)
                    elif not identity["confirmed"]:
                        joint_views = self.confirm_occluded_identity(views, pads, reg, audit, identity, vote["alternatives"][0])
                        if joint_views:
                            identity.update(confirmed=True, jointViews=joint_views)
                        elif registration.get("pairedDistalViews"):
                            # For a curled finger, use two directly measured DIP comparisons.
                            # Both must explain the pad through loading, and at least one
                            # must distinguish the two pad placements at all three phases.
                            paired = registration["pairedDistalViews"]
                            matched = np.array([v["camera"] in paired for v in views])
                            covered = (own >= .5).all(1) & supported[:, -1] & matched
                            if (covered.sum() >= 2 and (covered & supported.all(1)).any()
                                    and not ((rival >= .5) & (rival - own > .3)).all(1).any()
                                    and all(audit["nativeMotion"])):
                                identity.update(confirmed=True, pairedDistalViews=paired)
                    if texture_review:
                        # The surrounding texture can move with either finger. Require
                        # distinct reference placements to separate the same two pads
                        # at approach, contact and initial loading.
                        identity["confirmed"] = bool(identity["confirmed"] and clear and supported.all(1).sum() >= 2
                                                     and not ((rival >= .5) & (rival - own > .3)).all(1).any())
                    audit["identity"] = identity
                    if identity["confirmed"]:
                        chain = vote["alternatives"][0]
                        chain["evidence"] = vote["evidence"] = "role-swapped-pad-contact"
                    else:
                        audit["status"] = "ambiguous-pad-identity"
                    viable.append((audit, vote))
                else:
                    audit["status"] = "neighbor-pad-not-separated"
            trial_summary = dict(finger=digit, status=audit["status"])
            if "rgbPadRegistration" in audit:
                trial_summary["rgbPadRegistration"] = audit["rgbPadRegistration"]
            trials.append(trial_summary)
        window["contactHypothesisAudit"] = trials
        if len(viable) == 1 and viable[0][0]["status"] == "accepted":
            window["padTrackAudit"], window["strokeEvidence"]["withLeadAndCurl"] = viable[0]
        elif len(viable) == 1 and viable[0][0]["status"] == "ambiguous-pad-identity":
            return viable[0]

    def confirm_occluded_identity(self, views, pads, reg, audit, identity, chain):
        """Extend a seated identity across a partly covered pad with independent joint and RGB tracks."""
        from neighbor_joint_tracks import approach_tracks, matches_pad, measure_pair
        from review_layer import track

        own, rival = np.asarray(identity["coverage"]).transpose(2, 0, 1)
        supported = (own >= .5) & (own - rival > .3)
        earlier = supported[:, :2].all(1)
        if (earlier.sum() < 2 or not supported.all(1).any() or supported[:, 2].sum() != 1
                or ((rival >= .5) & (rival - own > .3)).any() or not all(audit["nativeMotion"])):
            return []
        interval = chain["intervals"][0]
        start, mid = [2 * np.float32(interval[k]) + .5 for k in ("start", "end")]
        gray = [cv2.cvtColor(im, cv2.COLOR_RGB2GRAY) for im in pads[3:5]]
        measured, valid = track(*gray, start)
        valid &= np.linalg.norm(measured - mid, axis=1) < 1.0
        if valid.sum() < max(6, .65 * len(start)):
            return []
        frames = [cv2.resize(im, SIZE, interpolation=cv2.INTER_AREA) for im in pads[:4]]
        observed = approach_tracks(frames, reg)
        if observed is None:
            return []
        path, reliable, body = observed
        skin = tip_features(frames[0], preserve_edges=True)[:, :, 0]
        ends = np.array([np.median(audit["approach"][k], axis=0) for k in ("start", "end")])
        travel = ends[1] - ends[0] - body
        cameras = []
        for v, matched in zip(views, earlier):
            if not matched:
                continue
            pair = measure_pair(self, v["reference"], frames[0], skin, path, reliable, reg)
            if pair is None or not matches_pad(pair, body, travel):
                continue
            pip, dip = [pair["joints"][joint][[0, -1]] for joint in ("pip", "dip")]
            if (np.linalg.norm(ends - dip, axis=1) <= 1.5 * np.linalg.norm(pip - dip, axis=1)).all() and (
                np.linalg.norm(dip[1] - dip[0] - body - travel) < .5 * np.linalg.norm(travel)
            ):
                cameras.append(v["camera"])
        return cameras if len(cameras) >= 2 else []

    def contact_identity(self, views, pads, reg, audit, chain):
        interval = chain["intervals"][0]
        tracks = [audit["approach"]["start"], interval["start"], interval["end"]]
        scale = np.float32(PAD_SIZE) / np.float32(SIZE)
        native_xy = [(np.float32(xy) + 0.5) * scale - 0.5 for xy in tracks]
        scores = []
        for view in views:
            phases = []
            for j, t in enumerate(PHASES):
                coverage = []
                for i in (view["reference"], view["rival"]):
                    mask, _ = area_mask(self.pad_images[i, j], self.pad_regions[i, j], pads[t], reg)
                    hits = sample_surface(mask.astype(np.uint8), native_xy[j], cv2.INTER_NEAREST)
                    coverage.append(float(hits.mean()))
                phases.append(coverage)
            scores.append(phases)
        scores = np.asarray(scores)
        own, rival = scores[:, :, 0], scores[:, :, 1]
        consistent = (own >= 0.5) & (own - rival > 0.3)
        contrary = (rival >= 0.5) & (rival - own > 0.3)
        # Preserve identity through the exposure transition, with corroboration at each phase.
        confirmed = (
            consistent.sum(0).min() >= 2
            and consistent[:, 1:].all(1).sum() >= 2
            and consistent.all(1).any()
            and not contrary.all(1).any()
        )
        return dict(
            confirmed=bool(confirmed),
            cameras=[v["camera"] for v in views],
            phaseVotes=consistent.sum(0).tolist(),
            coverage=scores.round(3).tolist(),
        )

    def review_sequence(self, w, folder, reg, seq, old, role, support):
        paths = [folder / f"{f:03d}.png" for f in seq]
        native = [load_rgb(path) for path in paths]
        if w["group"] in self.groups or any(hashlib.sha256(im).hexdigest() in self.hashes for im in native):
            raise ValueError("Contact calibration overlaps evaluation")
        if any(im.shape != native[0].shape for im in native):
            if old is None:
                w["padTrackAudit"]["status"] = "frame-size-changed"
            return
        frames = [image(path)[0] for path in paths]
        pads = [cv2.resize(im, PAD_SIZE, interpolation=cv2.INTER_AREA) for im in native]
        tracks = track_pad(frames, old, reg) if old is not None else None
        query = {t: displacements(frames[t], frames[u], reg) for t, u in ((0, 2), (3, 5))}
        if (old is not None and tracks is None) or any(v is None for v in query.values()):
            if old is None:
                w["padTrackAudit"]["status"] = "missing-body-motion"
            return
        views = self.collect_views(frames, query, tracks, reg, with_reference=True, limit=10)
        witnesses = [
            v
            for v in views
            if (role is None or v["role"] == role)
            and v["knuckles"][0]["following"] >= max(5, 0.65 * v["knuckles"][0]["samples"])
            and v["second"] > v["cost"] * 1.05
            and v["cost"] < 3
        ]
        if old is None:
            # Two placements must separate the competing digits on the same hand
            # and observe that same role moving both before and after the onset.
            strong = [
                v
                for v in witnesses
                if all(k["following"] >= max(5, 0.65 * k["samples"]) for k in v["knuckles"])
                and any(
                    other != v["role"] and DIGITS[other - 1][0] == DIGITS[v["role"] - 1][0]
                    for other in map(int, v["roleCosts"])
                )
                and v["second"] > 1.15 * v["cost"]
            ]
            roles = {v["role"] for v in strong}
            distinctive = [v for v in strong if v["cost"] < 1.6 and v["second"] > 1.25 * v["cost"]]
            continuation = next_exposure(w, seq[-1])
            if continuation:
                later = load_rgb(folder / f"{continuation['frame']:03d}.png")
                digest = hashlib.sha256(later).hexdigest()
                neighbor = self.neighbor_references
                if digest in self.hashes or (neighbor is not None and digest in neighbor.hashes):
                    raise ValueError("Continuation exposure overlaps calibration")
                if later.shape == native[-1].shape:
                    native.append(later)
            if len(strong) < 2 or len(roles) != 1 or not distinctive:
                w["padTrackAudit"].update(
                    status="insufficient-joint-consensus",
                    votes=[DIGITS[v["role"] - 1] for v in strong],
                )
                bank = self.neighbor_references
                if bank is not None:
                    if w["group"] in bank.groups or any(
                        hashlib.sha256(im).hexdigest() in bank.hashes for im in native
                    ):
                        raise ValueError("Neighbor calibration overlaps evaluation")
                    if len(native) == 7:
                        pads.append(cv2.resize(native[-1], PAD_SIZE, interpolation=cv2.INTER_AREA))
                    bank.review_neighbors(w, frames, seq, native, pads, reg)
                return
            role = roles.pop()
            witnesses = [v for v in witnesses if v["role"] == role]
        check = w["padTrackAudit"] = dict(
            finger=DIGITS[role - 1],
            views=[v["camera"] for v in witnesses],
            status="insufficient-joint-views",
        )
        if old is None:
            check.update(frames=seq, source="unseeded-joint-motion")
        if len(witnesses) < 2 or not any(
            v["knuckles"][1]["following"] >= max(5, 0.55 * v["knuckles"][1]["samples"]) for v in witnesses
        ):
            return
        self.review_witnesses(w, seq, old, role, support, native, pads, reg, check, witnesses)

    def review_neighbors(self, w, frames, seq, native, pads, reg):
        from neighbor_joint_tracks import compare_neighbors

        candidates = compare_neighbors(self, frames, reg)
        full = [v for v in candidates if "pip" in v["joints"]]
        if self.assess_neighbors(full, w, seq, native, pads, reg):
            return
        distal = [v for v in candidates if "pip" not in v["joints"] and v["rivalCost"] > 1.25 * v["cost"]]
        self.assess_neighbors(distal, w, seq, native, pads, reg, distal_only=True)

    def assess_neighbors(self, candidates, w, seq, native, pads, reg, *, distal_only=False):
        from neighbor_joint_tracks import distal_matches_pad, matches_pad, paired_pad_order

        trials, accepted = [], []
        minimum = 3 if distal_only else 2
        for role in sorted({v["role"] for v in candidates}):
            views = sorted((v for v in candidates if v["role"] == role), key=lambda v: v["cost"])
            if len(views) < minimum:
                continue
            # Keep the two best independent placements when one exceptionally close
            # match would otherwise exclude its corroborating view.
            upper_cost = max(views[minimum - 1]["cost"], views[0]["cost"] + 1.5)
            views = [v for v in views if v["cost"] <= upper_cost]
            check = dict(
                finger=DIGITS[role - 1],
                frames=seq,
                source="neighbor-joint-tracks",
                views=[v["camera"] for v in views],
                status="unconfirmed-pad",
            )
            trial = dict(w, strokeEvidence={"withLeadAndCurl": dict(w["strokeEvidence"]["withLeadAndCurl"])})
            self.review_witnesses(trial, seq, None, role, False, native, pads, reg, check, views)
            if check["status"] == "accepted":
                approach = check["approach"]
                delta = np.median(np.subtract(approach["end"], approach["start"]), axis=0)
                pitch = (
                    next(r["pitch"] for r in w["frames"] if r["frame"] == seq[3])
                    * SIZE[0]
                    / native[3].shape[1]
                )
                if distal_only:
                    aligned = [v for v in views if distal_matches_pad(v, v["body"], approach, pitch)]
                    check["missingProximalTrack"] = True
                else:
                    aligned = [v for v in views if matches_pad(v, v["body"], delta - v["body"])]
                    if len(aligned) < minimum and check.get("stickerLoad"):
                        aligned = [
                            v
                            for v in views
                            if v["neighborDip"] is not None
                            and distal_matches_pad(v, v["body"], approach, pitch)
                        ]
                        check["pairedPadOrder"] = True
                check["jointTracks"] = [
                    dict(
                        camera=v["camera"],
                        cost=v["cost"],
                        rivalCost=v["rivalCost"],
                        **{key: points.round(3).tolist() for key, points in v["joints"].items()},
                        **(
                            {"neighborDip": v["neighborDip"].round(3).tolist()}
                            if check.get("pairedPadOrder")
                            else {}
                        ),
                    )
                    for v in aligned
                ]
                if len(aligned) >= minimum and self.clear_neighbor_pad(aligned, pads, reg, check):
                    if check.get("pairedPadOrder") and not all(
                        paired_pad_order(
                            v,
                            np.median(approach["end"], axis=0),
                            np.median(check["neighborPad"]["end"], axis=0),
                            pitch,
                        )
                        for v in aligned
                    ):
                        check["status"] = "ambiguous-pad-order"
                    else:
                        accepted.append((check, trial["strokeEvidence"]["withLeadAndCurl"]))
                else:
                    check["status"] = (
                        "neighbor-motion-not-separated"
                        if len(aligned) < minimum
                        else "neighbor-pad-not-separated"
                    )
            trials.append(dict(finger=check["finger"], status=check["status"], views=len(views)))
        if len(accepted) == 1:
            w["padTrackAudit"], w["strokeEvidence"]["withLeadAndCurl"] = accepted[0]
        elif trials:
            audit = w["padTrackAudit"]
            audit.setdefault("neighborTrials", []).extend(trials)
        return bool(accepted)

    def clear_neighbor_pad(self, views, pads, reg, check):
        # Register the other finger's visible distal tissue independently at both ends
        # of the approach. Missing tissue cannot be used as evidence of separation.
        masks = []
        for j, t in enumerate((0, 3)):
            votes = np.zeros(pads[t].shape[:2], np.uint16)
            for v in views:
                i = v["reference"]
                region, _ = area_mask(self.pad_images[i, j], self.neighbor_regions[i, j], pads[t], reg)
                votes += region
            masks.append(votes)
        yy, xx = np.nonzero(masks[1] >= 2)
        if len(xx) < 5:
            return False
        end = np.float32(np.column_stack((xx, yy)))
        early, ok = transport(end, pads[3], pads[0], reg)
        ok &= sample_surface(masks[0], early, cv2.INTER_NEAREST) >= 2
        start_index = 0
        partial = check.get("missingProximalTrack", False)
        if (partial or ok.sum() < 5) and self.seated_images is not None and self.seated_regions is not None:
            votes = np.zeros(pads[2].shape[:2], np.uint16)
            for v in views:
                i = v["reference"]
                region, _ = area_mask(self.seated_images[i], self.seated_regions[i], pads[2], reg)
                votes += region
            if partial:
                core = resting_neighbor_core(pads, masks, votes, views, check)
                if core is None:
                    return False
                early, end = core
                ok = np.ones(len(end), bool)
            else:
                early, ok = transport(end, pads[3], pads[2], reg)
                ok &= sample_surface(votes, early, cv2.INTER_NEAREST) >= 2
                start_index = 2
        elif partial:
            return False
        if not partial and ok.sum() < 5:
            return False
        early, end = model_xy(early[ok]), model_xy(end[ok])
        seat = np.array(check["seat"])
        active = np.array(check["approach"]["end"])
        distances = np.linalg.norm(end - seat, axis=1)
        closest = np.argsort(distances)[:5]
        gap = float(np.median(distances[closest]))
        active_gap = float(np.median(np.sort(np.linalg.norm(active - seat, axis=1))[:5]))
        check["neighborPad"] = dict(
            frames=[check["frames"][start_index], check["frames"][3]],
            start=early[closest].round(3).tolist(),
            end=end[closest].round(3).tolist(),
            samples=int(len(end)),
            gap=gap,
            activeGap=active_gap,
        )
        return gap > active_gap + 2 and np.mean(distances < active_gap + 2) < 0.1

    def joint_guided_approach(self, pads, early_votes, start, witnesses, reg):
        from neighbor_joint_tracks import approach_tracks, matches_pad, measure_pair

        early = start.copy()
        visible = np.ones(len(start), bool)
        for j in (3, 2, 1):
            early, seen = transport(early, pads[j], pads[j - 1], reg)
            skin = tip_features(pads[j - 1], preserve_edges=True)[:, :, 0]
            visible &= seen & (sample_surface(skin, early) > 0.42)
        visible &= sample_surface(early_votes, early, cv2.INTER_NEAREST) >= 2
        if visible.sum() < 6:
            return None
        frames = [cv2.resize(im, SIZE, interpolation=cv2.INTER_AREA) for im in pads[:4]]
        approach = approach_tracks(frames, reg)
        if approach is None:
            return None
        path, reliable, body = approach
        skin = tip_features(frames[0], preserve_edges=True)[:, :, 0]
        travel = np.median(model_xy(start[visible]) - model_xy(early[visible]), axis=0) - body
        views = []
        for view in witnesses:
            pair = measure_pair(self, view["reference"], frames[0], skin, path, reliable, reg)
            if pair and matches_pad(pair, body, travel):
                views.append(view["camera"])
        if len(views) >= 2:
            return early, visible, views
        return None

    def review_witnesses(self, w, seq, old, role, support, native, pads, reg, check, witnesses):
        counts = np.zeros((3, PAD_SIZE[1], PAD_SIZE[0]), np.uint16)
        seats = []
        for v in witnesses:
            i = v["reference"]
            for j, t in enumerate(PHASES):
                mask, seat = area_mask(
                    self.pad_images[i, j],
                    self.pad_regions[i, j],
                    pads[t],
                    reg,
                    self.centers[i] if t == 3 else None,
                )
                counts[j] += mask
                if seat is not None:
                    seats.append(seat)
        check.update(
            status="no-shared-visible-pad",
            overlap=[int((m >= 2).sum()) for m in counts],
        )
        y, x = np.nonzero(counts[1] >= 2)
        if len(x) < 6:
            return
        start = np.float32(np.column_stack((x, y)))
        early, v0 = transport(start, pads[3], pads[0], reg)
        middle, v1 = transport(start, pads[3], pads[4], reg)
        end, v2 = transport(middle, pads[4], pads[5], reg)
        keep = (
            v0
            & v1
            & v2
            & (sample_surface(counts[0], early, cv2.INTER_NEAREST) >= 2)
            & (sample_surface(counts[2], middle, cv2.INTER_NEAREST) >= 2)
        )
        if keep.sum() < 6 and check.get("source") == "role-swapped-contact":
            linked = self.joint_guided_approach(pads, counts[0], start, witnesses, reg)
            if linked is not None:
                early, visible, views = linked
                keep = visible & v1 & v2 & (sample_surface(counts[2], middle, cv2.INTER_NEAREST) >= 2)
                check["approachJointViews"] = views
        check.update(status="tissue-track-lost", tracked=int(keep.sum()))
        if keep.sum() >= 6:
            positions = [p[keep] for p in (early, start, middle, end)]
        elif check.get("source") == "role-swapped-contact":
            from pad_registration import recover_pad

            recovered = recover_pad(self, pads, counts, start, witnesses, reg, track_seated=check.get("textureReview", False))
            if recovered is None:
                return
            positions, evidence = recovered
            check.update(rgbPadRegistration=evidence, tracked=len(positions[0]))
        else:
            return
        self.check_motion(w, seq, old, role, support, positions, native, pads, reg, check, seats)
        if check["status"] == "unconfirmed-contact-position" and check.get("source") == "role-swapped-contact":
            # Opposing viewpoints can place plausible seats on opposite sides of the cube.
            # Only reinterpret a split vote if the same observed pad tracks identify a seat.
            confirmed = []
            for view in witnesses:
                i = view["reference"]
                shared = np.ones(len(positions[0]), bool)
                seat = None
                for j, t in enumerate(PHASES):
                    mask, placement = area_mask(
                        self.pad_images[i, j], self.pad_regions[i, j], pads[t], reg,
                        self.centers[i] if t == 3 else None,
                    )
                    shared &= sample_surface(mask.astype(np.uint8), positions[j], cv2.INTER_NEAREST) > 0
                    if placement is not None:
                        seat = placement
                if seat is not None and shared.sum() >= max(6, .5 * len(shared)):
                    confirmed.append((view["camera"], seat))
            if len(confirmed) >= 3 and len(confirmed) < len(seats):
                check["trackedSeatViews"] = [camera for camera, _ in confirmed]
                self.check_motion(w, seq, old, role, support, positions, native, pads, reg, check,
                                  [seat for _, seat in confirmed])

    def check_motion(self, w, seq, old, role, support, positions, native, pads, reg, check, seats):
        early, start, middle, end = positions
        radius = (
            next(r["pitch"] for r in w["frames"] if r["frame"] == seq[3]) * PAD_SIZE[0] / native[3].shape[1]
        )
        scale = np.array(native[3].shape[1::-1]) / PAD_SIZE
        layer_rows = [r for r in w["frames"] if r["frame"] in seq[4:6]] if old is None else None
        sticker = moving_sticker(
            pads,
            (start, middle, end),
            seats,
            radius,
            scale,
            w.get("_reviewFits"),
            extended_frames(w, seq, len(native) - len(seq)),
            support or old is None,
            reg,
            check,
            layer_rows,
            native if old is None else None,
        )
        if sticker is None:
            return
        seat, shift1, shift2, step1, step2, first, follow = sticker
        lead = displacements(cv2.resize(pads[0], SIZE), cv2.resize(pads[3], SIZE), reg)
        if lead is None:
            check["status"] = "no-pre-turn-body-reference"
            return
        prior_in_seat_frame = early + 2 * lead[2]
        before = start - prior_in_seat_frame
        approach = np.linalg.norm(prior_in_seat_frame - seat, axis=1) - np.linalg.norm(start - seat, axis=1)
        check["approachGain"] = float(np.median(approach))
        if np.median(approach) < 0.45:
            check["status"] = "no-approach-to-contact"
            return
        coherent = (
            (np.linalg.norm(before, axis=1) > 0.9)
            & (np.linalg.norm(step1, axis=1) > 0.48)
            & (np.linalg.norm(step2, axis=1) > 0.75)
        )
        for travel, expected in ((step1, first), (step2, follow)):
            coherent &= (travel * expected).sum(1) > 0.80 * np.linalg.norm(travel, axis=1) * np.linalg.norm(
                expected
            )
        check.update(status="insufficient-load", coherent=int(coherent.sum()))
        if coherent.sum() < 6:
            return
        early, start, middle, end, step1, step2 = [
            p[coherent] for p in (early, start, middle, end, step1, step2)
        ]
        if old is not None and not support:
            oldxy = np.float32(old["intervals"][0]["start"])
            near = np.linalg.norm(model_xy(start)[:, None] - oldxy, axis=2).min(0)
            check.update(status="different-pad", oldPadOverlap=int((near < 2).sum()))
            if (near < 2).sum() < max(3, 0.45 * len(oldxy)):
                return
        elif support:
            check["status"] = "overlaps-rejected-support"
            if (
                np.linalg.norm(
                    np.median(model_xy(start), axis=0) - np.median(old["intervals"][0]["start"], axis=0)
                )
                < 0.5 * radius * SIZE[0] / PAD_SIZE[0]
            ):
                return
        photos = [
            native_tissue_motion(native[j], native[j + 1], shift * scale, model_xy(a), model_xy(b))
            for j, shift, a, b in ((3, shift1, start, middle), (4, shift2, middle, end))
        ]
        check.update(status="unverified-native-tissue", nativeMotion=photos)
        if photos[1] is None:
            return
        if photos[0] is None:
            # A small first rotation can be below one-exposure photometric resolution.
            # Require a direct onset-to-load registration agreeing with the two-step path.
            direct, ok = transport(start, pads[3], pads[5], reg)
            agrees = ok & (np.linalg.norm(direct - end, axis=1) < 0.9)
            span = None
            if agrees.sum() >= max(6, 0.70 * len(start)):
                span = native_tissue_motion(
                    native[3],
                    native[5],
                    (shift1 + shift2) * scale,
                    model_xy(start[agrees]),
                    model_xy(direct[agrees]),
                )
            if span is None and check.get("rgbPadRegistration"):
                # At the disappearing edge, reverse sampling starts on the tissue still
                # visible after onset. Check its motion again over the full load span.
                reverse = displacements(cv2.resize(pads[4], SIZE), cv2.resize(pads[3], SIZE), reg)
                full = displacements(cv2.resize(pads[3], SIZE), cv2.resize(pads[5], SIZE), reg)
                if reverse is not None and full is not None:
                    backward = native_tissue_motion(native[4], native[3], 2 * reverse[2] * scale,
                                                    model_xy(middle), model_xy(start))
                    if backward is not None:
                        span = native_tissue_motion(native[3], native[5], 2 * full[2] * scale,
                                                    model_xy(start), model_xy(end))
                        if span is not None:
                            photos[0] = dict(direction="reverse", **backward)
                            agrees = np.ones(len(start), bool)
            if span is not None:
                check.update(nativeSpan=dict(frames=[seq[3], seq[5]], **span))
            elif check.get("source") == "neighbor-joint-tracks":
                agrees = sticker_load(w, seq, native, start, middle, end, check)
                if agrees is None:
                    return
            elif check.get("textureReview"):
                from pad_registration import native_pad_texture

                texture = native_pad_texture(native[3], native[4], model_xy(start), model_xy(middle), shift1 * scale)
                if texture is None:
                    return
                photos[0] = texture
                agrees = np.ones(len(start), bool)
            else:
                return
            early, start, middle, end, step1, step2 = [
                xy[agrees] for xy in (early, start, middle, end, step1, step2)
            ]

        steps = [
            dict(
                finger=DIGITS[role - 1],
                sticker=None,
                frames=seq[j : j + 2],
                start=model_xy(a),
                end=model_xy(b),
                error=float(np.median(np.linalg.norm(m - np.median(m, axis=0), axis=1)) / radius),
                strength=photo["medianRgbGain"] if photo else 0.0,
            )
            for j, a, b, m, photo in (
                (3, start, middle, step1, photos[0]),
                (4, middle, end, step2, photos[1]),
            )
        ]
        choice = describe_chain(steps, "knuckle-and-pad-contact")
        choice.update(stickerRole="co-moving-reference", contactSticker=None)
        check.update(
            approach=dict(
                frames=[seq[0], seq[3]],
                start=model_xy(early).round(3).tolist(),
                end=model_xy(start).round(3).tolist(),
            )
        )
        check.update(status="accepted", padCenter=model_xy(np.median(start, axis=0)).tolist())
        vote = w["strokeEvidence"]["withLeadAndCurl"]
        vote.update(
            candidate=DIGITS[role - 1],
            evidence=choice["evidence"],
            alternatives=[choice, *vote["alternatives"]],
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ("windows", "labels", "paired"):
        parser.add_argument("--" + key, type=Path, nargs="+", required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    calibrate_pads(args.windows, args.labels, args.paired, args.output)
