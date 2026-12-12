"""Bracket a merged index/middle pair with separated RGB observations on both sides."""
from itertools import combinations

import cv2
import numpy as np

from finger_surfaces import native_tissue_motion, sample_surface
from joint_contact_gap import connected_sites
from pad_track_contact import sticker_material
from review_layer import track
from synthetic_fingers import DIGITS, SIZE
from tip_references import tip_features


def similarity(src, dst):
    # Similarities in complex coordinates also work for two held-in stickers.
    x, y = (v[:, 0] + 1j*v[:, 1] for v in (src, dst))
    centered = x - x.mean()
    gain = np.vdot(centered, y-y.mean()) / np.vdot(centered, centered).real
    return gain, y.mean() - gain*x.mean()


def warp(fit, points):
    z = points[..., 0] + 1j*points[..., 1]
    moved = z*fit[0] + fit[1]
    return np.float32(np.stack((moved.real, moved.imag), axis=-1))


def patch_location(images, box, mask, reach):
    x, y, width, height = box
    left, top = max(0, x-reach), max(0, y-reach)
    template = images[0][y:y+height, x:x+width]
    search = images[1][top:y+height+reach, left:x+width+reach]
    cost = cv2.matchTemplate(search, template, cv2.TM_SQDIFF, mask=mask)
    yy, xx = np.unravel_index(cost.argmin(), cost.shape)
    # A second near-equal minimum on a different sticker cannot constrain the layer.
    grid_y, grid_x = np.ogrid[:cost.shape[0], :cost.shape[1]]
    remote = (grid_y-yy)**2+(grid_x-xx)**2 >= max(3, reach//2)**2
    if remote.any() and cost[remote].min() < 1.08*cost[yy, xx] + 20*mask.sum():
        return None
    return np.array([left+xx-x, top+yy-y], dtype=int)


def sticker_plane(rows, images):
    """Match material and its boundary both ways, including stickers whose ID dropped."""
    a, b = rows
    pitch = min(a["pitch"], b["pitch"])
    materials = [sticker_material(im).astype(bool) for im in images]
    points, keys = [], []
    for key, rings in sorted(a["upperContours"].items()):
        polygons = [np.rint(r).astype(np.int32) for r in rings if len(r) >= 3]
        if not polygons:
            continue
        mask = np.zeros(images[0].shape[:2], np.uint8)
        cv2.fillPoly(mask, polygons, 1)
        yy, xx = np.nonzero(mask & materials[0])
        if len(xx) < 9:
            continue
        # Include the boundary so a flat, uniform sticker interior cannot place itself.
        expanded = cv2.dilate(mask, np.ones((5,5), np.uint8))
        x,y,w,h = cv2.boundingRect(expanded)
        template = expanded[y:y+h,x:x+w]
        reach = max(3, min(16, round(.55*pitch)))
        step = patch_location(images, (x,y,w,h), template, reach)
        if step is None:
            continue
        dx, dy = step
        back = patch_location(images[::-1], (x+dx,y+dy,w,h), template, reach)
        if back is None or np.linalg.norm(step+back) > 1.5:
            continue
        dest_y, dest_x = yy+dy, xx+dx
        source = images[0][yy,xx].astype(float)
        matched = materials[1][dest_y,dest_x] & (
            np.abs(source-images[1][dest_y,dest_x]).mean(axis=1) < 25)
        if matched.sum() < max(9, .55*len(xx)):
            continue
        center = np.float32([xx.mean(), yy.mean()])
        keys.append(key)
        points.append([center, center+step])
    audit = dict(colorMatched=keys, neighbors=[])
    if len(keys) < 3:
        return None, audit
    left, right = np.float32(points).transpose(1, 0, 2)
    if min(np.linalg.norm(x-y) for x,y in combinations(left, 2)) < .22*pitch:
        return None, audit
    if cv2.contourArea(cv2.convexHull(np.ascontiguousarray(left))) < .12*pitch**2:
        return None, audit
    errors = []
    for i in range(len(keys)):
        others = np.arange(len(keys)) != i
        prediction = warp(similarity(left[others], right[others]), left[i])
        errors.append(float(np.linalg.norm(right[i]-prediction)))
    audit["heldOutErrorsPx"] = np.round(errors, 2).tolist()
    if max(errors) > .15*pitch:
        return None, audit
    fit = similarity(left, right)
    if not .85 <= abs(fit[0]) <= 1.18:
        return None, audit
    audit.update(neighbors=keys, centers=left.astype(float).round(2).tolist(), steps=(right-left).astype(float).round(2).tolist())
    return (left, right, keys), audit


def anatomy(coords):
    dip, tip = coords[2:]
    if dip is None or tip is None:
        return None
    dip, tip = np.float32(dip), np.float32(tip)
    return np.stack((dip, .35*dip + .65*tip))


def guided_track(gray, other, sites, shift):
    # The anatomical estimate only places the search window. Returning to the
    # same native pixels and retaining their color is checked independently.
    previous = sites[:,None,:]
    initial = np.ascontiguousarray(previous+shift[:,None,:], dtype=np.float32)
    params = dict(winSize=(11,11), maxLevel=1, flags=cv2.OPTFLOW_USE_INITIAL_FLOW)
    forward, found, _ = cv2.calcOpticalFlowPyrLK(gray, other, previous, initial, **params)
    reverse, back, _ = cv2.calcOpticalFlowPyrLK(other, gray, forward, previous.copy(), **params)
    good = (found & back).ravel().astype(bool) & (np.linalg.norm(reverse[:,0]-sites,axis=1) < .8)
    return forward[:,0], good


def carry(shots, frames, estimates, radius, offset):
    """Move separate DIP and pad patches without reseeding a missing skin pixel."""
    anchor = estimates[frames[0]]
    start = anchor + offset
    samples = [connected_sites(shots[frames[0]][1], pt, radius) for pt in start]
    audit = dict(anchor=frames[0], seedPixels=[len(s) for s in samples])
    if min(map(len, samples)) < 6 or np.linalg.norm(start[0]-start[1]) <= 2*radius:
        return None, audit
    sites = np.concatenate(samples)
    initial = sites.copy()
    pad = np.arange(len(sites)) >= len(samples[0])
    history = {frames[0]: sites}
    for f, g in zip(frames, frames[1:]):
        gray, _, rgb = shots[f]
        other, skin, next_rgb = shots[g]
        if estimates[f] is not None and estimates[g] is not None:
            shift = (estimates[g]-estimates[f])[pad.astype(int)]
            moved, seen = guided_track(gray, other, sites, shift)
        else:
            moved, seen = track(gray, other, sites)
        seen &= sample_surface(skin.astype(np.uint8), moved, cv2.INTER_NEAREST) > 0
        seen &= np.abs(sample_surface(next_rgb, moved).astype(float)-sample_surface(rgb, sites)).mean(1) < 17
        sites, initial, pad = moved[seen], initial[seen], pad[seen]
        counts = [int((~pad).sum()), int(pad.sum())]
        if min(counts) < 6:
            audit.update(stoppedAt=g, survivingPixels=counts)
            return None, audit
        history = {k: v[seen] for k, v in history.items()}
        history[g] = sites
    centers = {f: anchor + np.stack([np.median((v-initial)[sel], axis=0) for sel in (~pad, pad)])
               for f,v in history.items()}
    audit["reached"] = frames[-1]
    return (centers, {f:v[pad]-offset for f,v in history.items()}), audit


def bracketing_paths(rows, shots, digit, frames, anchors, offset, pitch):
    other = digit[0] + ("3" if digit[1]=="2" else "2")
    audit = []
    valid = []
    a, b = frames
    estimates = {f: anatomy(row["handPose"][digit]) for f,row in rows.items()}
    radius = min(3., max(2., .13*pitch))
    for f in anchors:
        joints = anatomy(rows[f]["handPose"][digit])
        rival = anatomy(rows[f]["handPose"][other])
        if joints is None or rival is None:
            continue
        if np.linalg.norm(joints[1]-rival[1]) < .40*pitch or np.linalg.norm(joints[0]-rival[0]) < .24*pitch:
            continue
        seq = list(range(f,b+1)) if f < a else list(range(f,a-1,-1))
        result, log = carry(shots, seq, estimates, radius, offset)
        rival_sites = [len(connected_sites(shots[f][1], pt+offset, radius)) for pt in rival]
        log["rivalSeedPixels"] = rival_sites
        log["padSeparationPx"] = round(float(np.linalg.norm(joints[1]-rival[1])), 2)
        audit.append(log)
        if result is not None and min(rival_sites) >= 6:
            valid.append(result)
    return valid, audit


def contact_edge(row, pad, pitch, material):
    distances = []
    for key, rings in row["upperContours"].items():
        if key not in row["upper"]:
            continue
        for ring in rings:
            if len(ring) < 3:
                continue
            gap = cv2.pointPolygonTest(np.float32(ring), tuple(map(float, pad)), True)
            if -.28*pitch <= gap <= .06*pitch:
                mask = np.zeros(material.shape, np.uint8)
                cv2.fillPoly(mask, [np.rint(ring).astype(np.int32)], 1)
                y, x = np.nonzero(mask & material)
                if len(x) >= 6 and np.count_nonzero(np.hypot(x-pad[0],y-pad[1]) <= .42*pitch) >= 3:
                    distances.append(key)
    return set(distances)


def bracket_candidate(rows, shots, digit, frames, before, after, plane, offset, material):
    a, b = frames
    pitch = min(rows[a]["pitch"], rows[b]["pitch"])
    fw, fa = bracketing_paths(rows, shots, digit, frames, before, offset, pitch)
    bw, ba = bracketing_paths(rows, shots, digit, frames, after, offset, pitch)
    audit = dict(forward=fa, backward=ba, status="no-two-sided-skin-track")
    if not fw or not bw:
        return audit
    centers = np.stack([[path[0][f] for f in frames] for path in fw+bw])
    # Both bones must return to the same locations from all viable anchors.
    spread = np.linalg.norm(centers[:,None]-centers[None,:],axis=-1).max()
    audit["maxDisagreementPx"] = round(float(spread),2)
    if spread > .13*pitch:
        audit["status"] = "inconsistent-return-paths"
        return audit
    joints = np.median(centers,axis=0)
    audit["jointsAndPads"] = joints.astype(float).round(2).tolist()
    audit["status"] = "missing-neighbor-motion"
    if plane is None:
        return audit
    neighbors, destinations, keys = plane
    left, right = joints[:,1]
    edges = contact_edge(rows[a], left, pitch, material[0]) | contact_edge(rows[b], right, pitch, material[1])
    # At least two witnesses separate from the possible contact, local to the
    # pad. A remote rotating face alone does not establish contact.
    local = [k for k,c in zip(keys,neighbors) if k not in edges and np.linalg.norm(left-c) <= 2*pitch]
    audit.update(nearEdges=sorted(edges), localNeighbors=local)
    if not edges or len(local) < 2:
        audit["status"] = "no-local-contact-edge"
        return audit
    independent = np.array([k not in edges for k in keys])
    if independent.sum() < 3:
        return audit
    fit = similarity(neighbors[independent], destinations[independent])
    common = sorted(rows[a]["body"].keys() & rows[b]["body"].keys())
    if len(common) < 3:
        return audit
    body_steps = np.float32([np.subtract(rows[b]["body"][k],rows[a]["body"][k]) for k in common])
    body = np.median(body_steps, axis=0)
    expected = warp(fit,left)-left-body
    observed = right-left-body
    if (np.max(np.linalg.norm(body_steps-body,axis=1)) > .15*pitch or
            min(np.linalg.norm(expected), np.linalg.norm(observed)) < .14*pitch or
            np.linalg.norm(expected-observed) > .14*pitch or
            np.dot(expected,observed) < .9*np.linalg.norm(expected)*np.linalg.norm(observed)):
        audit["status"] = "layer-motion-disagrees"
        return audit
    rgb = [shots[f][2] for f in frames]
    scale = np.array(SIZE)/rgb[0].shape[1::-1]
    for _, samples in (fw[0],bw[0]):
        measured = [(samples[f]+offset+.5)*scale-.5 for f in frames]
        if native_tissue_motion(*rgb,body,*measured) is None:
            audit["status"] = "unverified-native-tissue"
            return audit
    audit["status"] = "supported"
    audit["padSamples"] = [fw[0][1][f].astype(float).round(3).tolist() for f in frames]
    return audit


def bracket_review(rows, images, cropped, offset, onset, max_gap):
    rows = {r["frame"]:r for r in rows}
    a,b = onset
    if b != a+1 or not 0 < rows[b]["ptsMs"]-rows[a]["ptsMs"] <= max_gap:
        return dict(frames=onset, status="discontinuous-onset", candidates={})
    if len({image.shape for image in images.values()}) != 1:
        return dict(frames=onset, status="inconsistent-image-size", candidates={})
    before, after = [], []
    for bound, step, output in ((a,-1,before),(b,1,after)):
        f = bound
        while f+step in rows and 0 < step*(rows[f+step]["ptsMs"]-rows[f]["ptsMs"]) <= max_gap:
            f += step
            output.append(f)
    shots = {}
    for f in [*before,a,b,*after]:
        rgb = images[f]
        skin = (tip_features(rgb,preserve_edges=True)[:,:,0] > .45) & (sticker_material(rgb)==0)
        shots[f] = cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY), skin, rgb
    plane, layer = sticker_plane([rows[a],rows[b]],cropped)
    material = [sticker_material(rgb).astype(bool) for rgb in cropped]
    candidates = {d:bracket_candidate(rows,shots,d,onset,before,after,plane,offset,material) for d in DIGITS}
    return dict(frames=onset, layer=layer, candidates=candidates)


def bracket_vote(views, pitch, image_shape):
    choices = []
    for result in views.values():
        candidates = result["candidates"]
        supported = [d for d,v in candidates.items() if v["status"] == "supported"]
        if len(supported) != 1:
            return None
        digit = supported[0]
        joints = np.float32(candidates[digit]["jointsAndPads"])
        # Require measured competing pads, including the opposite support hand.
        # Two fingers meeting in projection must have a closer same-identity
        # return path than either possible swapped assignment.
        for rival, row in candidates.items():
            if rival == digit:
                continue
            if "jointsAndPads" not in row:
                return None
            distances = np.linalg.norm(joints-np.float32(row["jointsAndPads"]), axis=-1)
            uncertainty = max(candidates[digit]["maxDisagreementPx"], row["maxDisagreementPx"])
            if np.any(distances.min(axis=1) < max(2., uncertainty*2)):
                return None
        choices.append((digit, joints, candidates[digit]))
    (digit, joints, original), (other, reflected, repeat) = choices
    common = sorted(set(original["localNeighbors"]) & set(repeat["localNeighbors"]))
    if digit != other or len(common)<2 or np.max(np.linalg.norm(joints-reflected, axis=-1)) > .14*pitch:
        return None
    frames = views["original"]["frames"]
    samples = (np.asarray(original["padSamples"])+.5)*np.array(SIZE)/image_shape[1::-1]-.5
    evidence = "bracketed-pad-with-neighbor-motion"
    chain = dict(finger=digit, frames=frames, evidence=evidence, contactSticker=None, sticker=common[0],
                 stickerRole="co-moving-reference", neighborStickers=common, sampleSize=list(SIZE),
                 intervals=[dict(frames=frames,start=samples[0].round(3).tolist(),end=samples[1].round(3).tolist())])
    return dict(candidate=digit,evidence=evidence,alternatives=[chain])
