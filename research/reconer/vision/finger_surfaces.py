"""Transfer Blender frontmost finger labels to RGB to test otherwise unresolved strokes."""
import hashlib

import cv2
import numpy as np

from joint_crops import load_rgb
from joint_references import cube_signature, hand_signature
from synthetic_fingers import DIGITS, SIZE, image, paired_view, read
from tip_references import tip_features

# Blender's palm and finger material indices are distinct for each anatomical hand.
PART_IDS = (102, 103, 112, 113)


def silhouette(mask):
    blurred = cv2.GaussianBlur(mask.astype(np.float32), (5, 5), 1.5)
    return cv2.resize(blurred, (20, 14), interpolation=cv2.INTER_AREA).ravel()


def hand_layout(mask):
    left = (mask >= 100) & (mask <= 105)
    right = (mask >= 110) & (mask <= 115)
    order = -1
    if left.any() and right.any():
        offset = np.argwhere(left).mean(0) - np.argwhere(right).mean(0)
        axis = np.abs(offset).argmax()
        if abs(offset[axis]) >= 2:
            order = int(2 * axis + (offset[axis] > 0))
    return silhouette(left | right), order


def pad_view_descriptor(rgb):
    # Orientations of the outer fingers and wrists distinguish mirrored grips.
    # Omit the center so that a sticker scramble cannot determine handedness.
    gray = cv2.GaussianBlur(cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY), (3, 3), .7).astype(np.float32)/255
    dx, dy = cv2.Sobel(gray, -1, 1, 0), cv2.Sobel(gray, -1, 0, 1)
    strength, angle = cv2.cartToPolar(dx, dy)
    strength = np.minimum(strength, .5)
    strength[24:61, 36:85] = 0
    orientation = (angle % np.pi)*(6/np.pi)
    bands = []
    for i in range(6):
        distance = np.abs(orientation-i)
        weight = np.maximum(0, 1-np.minimum(distance, 6-distance))
        bands.append(cv2.resize(cv2.GaussianBlur(weight*strength, (11, 11), 3.3), (12, 8), interpolation=cv2.INTER_AREA))
    hist = np.stack(bands, axis=-1)
    return (hist/np.maximum(.045, np.linalg.norm(hist, axis=-1, keepdims=True))).ravel()


def attach_surfaces(args):
    with np.load(args.base_model, allow_pickle=False) as bank:
        base_version = int(bank["version"])
        if base_version not in (4, 5, 6, 7, 8, 9):
            raise ValueError("Surface calibration requires a v4 through v9 base model")
        data = dict(bank)
    images, parts, cameras = [], [], []
    layouts, orders, directions = [], [], []
    groups, views, hashes = (set(data[k]) for k in ("groups", "views", "fingerprints"))
    placements, frames = {}, {}
    for window in read(args.windows):
        view = paired_view(window)
        if window.get("cameraGroup") in (None, ""):
            raise ValueError("Specify the physical cameraGroup for each surface training window")
        camera = str(window["cameraGroup"])
        if window["boundary"] != "synthetic" or placements.setdefault(view, camera) != camera:
            raise ValueError("Expected synthetic training windows with consistent camera placements")
        frames.setdefault(view, set()).update(r["frame"] for r in window["frames"])
        groups.add(window["group"])
        views.add(view)
    active_cameras = {placements[view] for view, selected in frames.items() if selected}
    if len(active_cameras) < 3 or sum(map(len, frames.values())) > 1600:
        raise ValueError("Use at least three camera placements and at most 1600 surface frames")
    for view, selected in frames.items():
        directory = args.paired/view
        rows = read(directory/"labels.json")
        remaining = selected.copy()
        with np.load(directory/"frontmost.npz", allow_pickle=False) as ref:
            masks = ref["mask"]
            if base_version >= 7 and "distal" not in ref.files:
                raise ValueError("Pad calibration requires depth-tested distal tissue masks")
            tissue = ref["distal"] if base_version >= 7 else masks
            if tissue.shape != masks.shape:
                raise ValueError("Distal tissue and frontmost masks must have the same shape")
            for row, mask, visible_part in zip(rows, masks, tissue, strict=True):
                frame = row["frame"]
                if frame not in selected:
                    continue
                remaining.remove(frame)
                rgb = load_rgb(directory/f"{frame:03}.png")
                if rgb.shape[:2] != mask.shape:
                    raise ValueError("Mismatched RGB and frontmost mask")
                labels = np.zeros(mask.shape, np.uint8)
                for i, part in enumerate(PART_IDS, 1):
                    labels[(visible_part == part) & (mask == part)] = i
                hashes.add(hashlib.sha256(rgb).hexdigest())
                parts.append(cv2.resize(labels, SIZE, interpolation=cv2.INTER_NEAREST_EXACT))
                images.append(cv2.resize(rgb, SIZE, interpolation=cv2.INTER_AREA))
                cameras.append(placements[view])
                if base_version >= 6:
                    layout, order = hand_layout(cv2.resize(mask, SIZE, interpolation=cv2.INTER_NEAREST_EXACT))
                    layouts.append(layout)
                    orders.append(order)
                    if base_version >= 7:
                        left = np.argwhere((mask >= 100) & (mask <= 105))
                        right = np.argwhere((mask >= 110) & (mask <= 115))
                        offset = left.mean(0)-right.mean(0) if order >= 0 else np.zeros(2)
                        directions.append(offset/max(1., np.linalg.norm(offset)))
        if remaining:
            raise ValueError(f"Missing surface training frames in view {view}")
    prefix = {4: "surface_", 5: "extra_surface_", 6: "dorsal_surface_", 7: "pad_surface_", 8: "oblique_surface_", 9: "paired_surface_"}[base_version]
    data[prefix+"parts"] = np.stack(parts)
    data[prefix+"images"] = np.stack(images)
    data[prefix+"views"] = cameras
    if base_version >= 6:
        data[prefix+"layouts"] = np.stack(layouts)
        data[prefix+"orders"] = orders
    if base_version >= 7:
        data[prefix+"directions"] = np.asarray(directions, np.float32)
        descriptors = np.stack([pad_view_descriptor(im) for im in images])
        data[prefix+"descriptors"] = descriptors
        # Learn the typical nearest *other-camera* distance using training only.
        norms = np.einsum('ij,ij->i', descriptors, descriptors, dtype=np.float64)
        products = np.einsum('ik,jk->ij', descriptors, descriptors, dtype=np.float64)
        distances = np.maximum(0, norms[:, None] + norms - 2*products)/descriptors.shape[1]
        distances[np.equal.outer(cameras, cameras)] = np.inf
        data[prefix+"fit_limit"] = np.quantile(distances.min(1), .95)
    data.update(version=base_version+1, groups=sorted(groups), views=sorted(views), fingerprints=sorted(hashes))
    with args.model.open("xb") as output:
        np.savez_compressed(output, **data)


class SurfaceReferences:
    def __init__(self, data, prefix="surface_"):
        self.audit_direct_identity = prefix in ("dorsal_surface_", "pad_surface_", "oblique_surface_", "paired_surface_")
        self.verify_local_support = self.audit_direct_identity or prefix == "extra_surface_"
        self.parts = data[prefix+"parts"]
        self.views = data[prefix+"views"]
        self.images = data[prefix+"images"]
        if self.audit_direct_identity:
            self.layouts = data[prefix+"layouts"]
            self.orders = data[prefix+"orders"]
            self.camera_rows = [np.flatnonzero(self.views == v) for v in np.unique(self.views)]
        self.pad_directions = data[prefix+"directions"] if prefix in ("pad_surface_", "oblique_surface_", "paired_surface_") else None
        if self.pad_directions is not None:
            self.descriptors = data[prefix+"descriptors"]
            self.fit_limit = float(data[prefix+"fit_limit"])
        self.hands = np.stack([[hand_signature(im, left) for im in self.images] for left in (True, False)])
        self.cubes = np.stack([cube_signature(im) for im in self.images])
        y, x = np.mgrid[:SIZE[1], :SIZE[0]]
        self.grid = np.stack((x, y), axis=2).astype(np.float32)

        self.local = np.stack([[self.local_signature(im, left) for im in self.images] for left in (True, False)])

    @staticmethod
    def local_signature(rgb, left):
        center = 42 if left else 77
        crop = tip_features(rgb)[15:65, center-23:center+24]
        return cv2.resize(crop, (20, 20), interpolation=cv2.INTER_AREA).ravel()

    def neighbors(self, distances, half, local):
        # Whole-hand matching selects one example per camera. For the area near
        # the cube, retain distinct poses from that camera as local alternatives.
        groups = {}
        capacity, poses = (8, 3) if local else (9, 1)
        for index in distances.argsort(kind="stable"):
            if not np.isfinite(distances[index]):
                break
            camera = self.views[index]
            if camera not in groups and len(groups) == capacity:
                continue
            pool = groups.setdefault(camera, [])
            if len(pool) < poses and all(np.mean((self.local[half, index]-self.local[half, j])**2) > .001 for j in pool):
                pool.append(index)
            if len(groups) == capacity and all(len(g) == poses for g in groups.values()):
                break
        return groups.values()

    def compatible_layout(self, rgb):
        # Both image halves must use the same anatomical arrangement. One
        # physical camera gets one vote regardless of its number of poses.
        if getattr(self, "pad_directions", None) is not None:
            distances = ((self.descriptors-pad_view_descriptor(rgb))**2).mean(1)
            distances[self.orders < 0] = np.inf
            best = sorted((indices[distances[indices].argmin()] for indices in self.camera_rows), key=distances.__getitem__)
            empty = np.zeros(len(distances), bool)
            if len(best) < 3 or distances[best[0]] > self.fit_limit or not np.isfinite(distances[best[2]]):
                return empty
            direction = self.pad_directions[best[:3]].mean(0)
            direction /= max(np.linalg.norm(direction), 1e-6)
            compatible = self.pad_directions @ direction >= np.cos(np.pi/4)
            rivals = [distances[i] for i in best if not compatible[i]]
            if not compatible[best[:3]].all() or (rivals and min(rivals) <= 1.1*distances[best[2]]):
                return empty
            return compatible
        _, saturation, value = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).astype(np.float32).transpose(2, 0, 1)
        skin = tip_features(rgb)[:, :, 0]
        query = silhouette(skin * np.clip((value-22)/28, 0, 1) * np.clip((170-saturation)/40, 0, 1))
        distances = ((self.layouts-query)**2).mean(1)
        distances[self.orders < 0] = np.inf
        best = sorted((indices[distances[indices].argmin()] for indices in self.camera_rows),
                      key=distances.__getitem__)
        votes = [self.orders[i] for i in best[:5] if np.isfinite(distances[i])]
        if len(votes) < 3:
            return np.zeros(len(distances), bool)
        counts = np.bincount(votes)
        winner = counts.argmax()
        return (self.orders == winner) & (counts[winner] >= np.ceil(.8 * len(votes)))

    def alignment(self, rgb, i, registration):
        src = self.images[i]
        back, forward = registration.fields(rgb, src)
        sample = self.grid+back
        cycle = np.linalg.norm(back+cv2.remap(forward, sample, None, cv2.INTER_LINEAR), axis=2)
        warped = cv2.remap(src, sample, None, cv2.INTER_LINEAR)
        diff = np.abs(warped.astype(np.float32)-rgb).mean(2)
        parts = cv2.remap(self.parts[i], sample, None, cv2.INTER_NEAREST)
        return cycle, cv2.blur(diff, (5, 5)), cv2.blur(diff, (13, 13)), parts

    def transfer_labels(self, rgb, registration, half, distances, local, cache):
        mass = np.zeros((*rgb.shape[:2], 5), np.float32)
        support = np.zeros_like(mass)
        lowest = distances.min()
        for pool in self.neighbors(distances, half, local):
            confidence = np.zeros(rgb.shape[:2], np.float32)
            labels = np.zeros(rgb.shape[:2], np.uint8)
            verified = np.zeros(rgb.shape[:2], bool)
            for i in pool:
                if i not in cache:
                    cache[i] = self.alignment(rgb, i, registration)
                cycle, small, large, parts = cache[i]
                if local:
                    error = .55*small+.45*large
                    weight = np.exp(-(distances[i]-lowest)/.02-error/14-cycle/1.1)
                    weight[error > 40] = 0
                else:
                    weight = np.exp(-(distances[i]-lowest)/.045-small/20-cycle/1.5)
                    weight[small > 45] = 0
                weight[cycle > 2] = 0
                better = weight > confidence
                confidence[better], labels[better] = weight[better], parts[better]
                if self.verify_local_support and local:
                    # The whole-hand distance ranks views. Independence of a local
                    # observation is checked on the matched tissue in each camera.
                    verified[better] = ((cycle[better] < .75) & (error[better] < 18)
                                        & (small[better] < 18))
            supported = (confidence > (.045 if local else .08)) | verified
            # Each physical training camera contributes at most one label per pixel.
            for label in range(5):
                hit = labels == label
                mass[:, :, label] += confidence*hit
                support[:, :, label] += supported & hit
        best = mass.argmax(2)
        count = np.take_along_axis(support, best[:, :, None], axis=2)[:, :, 0]
        agree = mass.max(2) >= (.62 if local else .65)*np.maximum(.001, mass.sum(2))
        return np.where(agree & (count >= 3), best, 0)

    def predict(self, rgb, registration):
        cube = ((self.cubes-cube_signature(rgb))**2).mean(1)
        result = np.zeros(rgb.shape[:2], np.uint8)
        if self.audit_direct_identity:
            compatible = self.compatible_layout(rgb)
            if not compatible.any():
                return result
            cube[~compatible] = np.inf
        cache = {}
        for half, left in enumerate((True, False)):
            hand = ((self.hands[half]-hand_signature(rgb, left))**2).mean(1)
            local = ((self.local[half]-self.local_signature(rgb, left))**2).mean(1)
            broad = self.transfer_labels(rgb, registration, half, hand+.6*cube, False, cache)
            detail = self.transfer_labels(rgb, registration, half, local+.23*hand+.10*cube, True, cache)
            labels = np.where(broad == detail, broad, np.where(broad == 0, detail, np.where(detail == 0, broad, 0)))
            region = slice(0, SIZE[0]//2) if left else slice(SIZE[0]//2, None)
            result[:, region] = labels[:, region]
        result[tip_features(rgb)[:, :, 0] < .30] = 0
        return result


def sticker_edges(row, scale, shape):
    """Signed distance to the visible outline, positive outside the sticker."""
    edges = {}
    for name, polygons in row.get("upperContours", {}).items():
        rings = [np.rint(np.asarray(p)*scale).astype(np.int32) for p in polygons if len(p) >= 3]
        if name not in row["upper"] or not rings:
            continue
        inside = np.zeros(shape, np.uint8)
        cv2.fillPoly(inside, rings, 1)
        outline = np.ones(shape, np.uint8)
        cv2.polylines(outline, rings, True, 0, 1)
        distance = cv2.distanceTransform(outline, cv2.DIST_L2, 3)
        distance[inside > 0] *= -1
        edges[name] = distance / (row["pitch"]*scale.mean())
    return edges


def direct_identity_patches(a, b):
    """Contiguous tissue identified directly in both exposures, without a contact assumption."""
    if b["fields"] is None or b["row"]["frame"] != a["row"]["frame"]+1:
        return {}
    forward, backward = b["fields"]
    y, x = np.indices(a["raw"].shape)
    xy = np.stack((x, y), axis=2).astype(np.float32)+forward
    h, w = x.shape
    inside = (xy[:,:,0] >= 0) & (xy[:,:,0] < w-1) & (xy[:,:,1] >= 0) & (xy[:,:,1] < h-1)
    cycle = np.linalg.norm(forward+cv2.remap(backward, xy, None, cv2.INTER_LINEAR), axis=2)
    target = cv2.remap(b["raw"], xy, None, cv2.INTER_NEAREST)
    moved = cv2.remap(b["rgb"], xy, None, cv2.INTER_LINEAR)
    agrees = inside & (cycle < .9) & (cv2.absdiff(moved, a["rgb"]).mean(axis=2) < 20)
    patches = {}
    for label, digit in enumerate(DIGITS, 1):
        valid = agrees & (a["raw"] == label) & (target == label)
        count, components, stats, _ = cv2.connectedComponentsWithStats(valid.astype(np.uint8), connectivity=8)
        if count <= 1:
            continue
        largest = 1+stats[1:, cv2.CC_STAT_AREA].argmax()
        _, _, width, height, area = stats[largest]
        if area < 5 or min(width, height) < 2:
            continue
        keep = components == largest
        end = xy[keep]
        if len(np.unique(np.rint(end), axis=0)) < .6*area:
            continue
        patches[digit] = dict(start=np.column_stack((x[keep], y[keep])).tolist(), end=end.round(2).tolist())
    return patches


def seated_before_push(previous, onset, vote):
    """Trace the pushing tissue back to a nearby edge while the sticker was still."""
    sticker = vote["sticker"]
    if onset["fields"] is None or any(sticker not in shot["edges"] for shot in (previous, onset)):
        return None
    a, b = previous["row"], onset["row"]
    common = a["body"].keys() & b["body"].keys()
    if len(common) < 2:
        return None
    body = np.median([np.subtract(b["body"][k], a["body"][k]) for k in common], axis=0)
    if np.linalg.norm(np.subtract(b["upper"][sticker], a["upper"][sticker])-body) > .07*b["pitch"]:
        return None
    xy = vote["start"].astype(np.float32)
    forward, backward = onset["fields"]
    prior = xy + sample_surface(backward, xy)
    cycle = np.linalg.norm(prior + sample_surface(forward, prior) - xy, axis=1)
    label = 1 + DIGITS.index(vote["finger"])
    old_gap = sample_surface(previous["edges"][sticker], prior)
    new_gap = sample_surface(onset["edges"][sticker], xy)
    old_rgb = sample_surface(previous["rgb"], prior).astype(float)
    x, y = vote["start"].T
    valid = ((cycle < .8) & (np.abs(old_rgb-onset["rgb"][y, x]).mean(1) < 18)
             & (sample_surface(previous["raw"], prior, cv2.INTER_NEAREST) == label)
             & (onset["raw"][y, x] == label) & (new_gap >= -.06) & (new_gap <= .30)
             & (old_gap >= -.06) & (old_gap <= .47) & (new_gap <= old_gap+.07))
    if valid.sum() < 5:
        return None
    return valid, dict(frames=[a["frame"], b["frame"]], samples=int(valid.sum()),
                       medianGapBefore=float(np.median(old_gap[valid])), medianGapAfter=float(np.median(new_gap[valid])))


def seated_onset_trajectory(previous, shots, anchor, patch):
    """Corroborate a small first displacement with the same pad and edge on the next exposure."""
    path = onset_trajectory(shots, anchor, 1)
    if not path:
        return None
    # All intervals in onset_trajectory share point indices. Keep only points
    # directly identified at onset and independently seated in the earlier frame.
    start = np.rint(path[0]["start"]).astype(int)
    direct = set(map(tuple, patch["start"]))
    selected = np.flatnonzero([tuple(point) in direct for point in start])
    if len(selected) < 5:
        return None
    witness = seated_before_push(previous, shots[0], dict(path[0], start=start[selected]))
    if witness is None:
        return None
    valid, seat = witness
    selected = selected[valid]
    retained = [dict(v, start=v["start"][selected], end=v["end"][selected]) for v in path]
    chain = describe_chain(retained, "seated-pad-trajectory")
    chain.update(seat=seat, anchorInterval=anchor["frames"], stickerRole="co-moving-reference", contactSticker=None)
    return chain


def native_tissue_motion(before, after, body, start, end):
    """Compare moving and body-fixed explanations at the same native-resolution tissue samples."""
    if before.shape != after.shape:
        return None
    size = np.array(before.shape[1::-1])
    scale = size / SIZE
    offsets = np.float32([[0, 0], [-1, 0], [1, 0], [0, 1], [0, -1]])
    def grid(points):
        centers = (np.asarray(points) + .5) * scale - .5
        return (centers[:, None, :] + offsets).astype(np.float32)
    src, moved = grid(start), grid(end)
    still = src + np.float32(body)
    skin_a = tip_features(before, preserve_edges=True)[:, :, 0]
    skin_b = tip_features(after, preserve_edges=True)[:, :, 0]
    valid = np.ones(src.shape[:2], bool)
    for field, xy in ((skin_a, src), (skin_b, moved), (skin_b, still)):
        valid &= ((xy >= 0) & (xy < size-1)).all(2) & (cv2.remap(field, xy, None, cv2.INTER_LINEAR) > .45)
    colors = cv2.remap(before, src, None, cv2.INTER_LINEAR).astype(np.float32)
    def residual(xy):
        return np.abs(cv2.remap(after, xy, None, cv2.INTER_LINEAR) - colors).mean(2)
    # At least three of five neighboring native pixels must show tissue under
    # both hypotheses. A flat patch or motion confined to a sticker cannot vote.
    eligible = valid.sum(1) >= 3
    if eligible.sum() < 5:
        return None
    gain = np.nanmedian(np.where(valid, residual(still)-residual(moved), np.nan)[eligible], axis=1)
    votes = int(np.count_nonzero(gain > 1))
    if votes < 5 or votes <= len(gain)/2:
        return None
    return dict(samples=len(gain), movingSamples=votes, medianRgbGain=float(np.median(gain)))


def corroborated_pad_span(previous, shots, span, later, patch):
    """Resolve a small first step by registering the whole load and its final step independently."""
    a, b, c = shots
    digit, sticker = span["finger"], span["sticker"]
    if (later["finger"], later["sticker"]) != (digit, sticker):
        return None
    frames = [shot["row"]["frame"] for shot in shots]
    if (frames != list(range(frames[0], frames[0]+3)) or previous["row"]["frame"] != frames[0]-1
            or span["frames"] != frames[::2] or later["frames"] != frames[1:] or c["fields"] is None):
        return None
    # Intersect by the exact initial pixel. Keep its direct anatomical match
    # in the middle exposure, then transport it from there to the final one.
    direct = {tuple(point): end for point, end in zip(patch["start"], patch["end"])}
    selected = [i for i, point in enumerate(span["start"]) if tuple(point) in direct]
    if len(selected) < 5:
        return None
    start = span["start"][selected]
    witness = seated_before_push(previous, a, dict(span, start=start))
    if witness is None:
        return None
    seated, seat = witness
    start = start[seated]
    middle = np.float32([direct[tuple(point)] for point in start])
    end = middle + sample_surface(c["fields"][0], middle)
    cross_end = span["end"][selected][seated]
    # The following measurement must cover the same pixels on both ends.
    # Reverse matching returns unique indices into our integer-start span.
    shape = a["raw"].shape
    code = 1 + DIGITS.index(digit)
    valid = (((end >= 0) & (end < (shape[1]-1, shape[0]-1))).all(1)
             & (np.linalg.norm(end-cross_end, axis=1) < .9)
             & (np.linalg.norm(end+sample_surface(c["fields"][1], end)-middle, axis=1) < .9)
             & (sample_surface(c["raw"], end, cv2.INTER_NEAREST) == code))
    # A rounded middle may be shared by several input points. Allocate it
    # once in the independent later measurement.
    indices = np.flatnonzero(valid)
    if len(indices) < 5:
        return None
    rounded = np.rint(middle[indices]).astype(int)
    _, distinct = np.unique(rounded, axis=0, return_index=True)
    indices = indices[distinct]
    matched = matching_witness_samples(later["start"], later["end"],
                                       dict(start=np.rint(middle[indices]).astype(int), end=end[indices]), shape)
    keep = indices[matched]
    if len(keep) < 5:
        return None
    chain = measured_pad_path(shots, start[keep], middle[keep], end[keep], digit, sticker, "seated-pad-span")
    if chain is None:
        return None
    chain.update(seat=seat, spanFrames=span["frames"], stickerRole="co-moving-reference", contactSticker=None)
    return chain


def measured_pad_path(shots, start, middle, end, digit, sticker, evidence):
    a, b, c = shots
    path = []
    for left, right, src, dst in ((a, b, start, middle), (b, c, middle, end)):
        row, other = left["row"], right["row"]
        common = row["body"].keys() & other["body"].keys()
        if len(common) < 2:
            return None
        scale = left["scale"]
        body = np.median([np.subtract(other["body"][k], row["body"][k]) for k in common], axis=0)*scale
        layer = np.subtract(other["upper"][sticker], row["upper"][sticker])*scale-body
        length = np.linalg.norm(layer)
        motion = dst-src-body
        pitch = row["pitch"]*scale.mean()
        if length < .02*pitch or np.median(motion @ layer) <= 0:
            return None
        error = np.median(np.linalg.norm(motion-layer, axis=1))/pitch
        if error > .16:
            return None
        path.append(dict(finger=digit, sticker=sticker, frames=[row["frame"],other["frame"]],
                         start=src, end=dst, strength=float(length/pitch), error=float(error)))
    return describe_chain(path, evidence)


def approaching_pad(lead, shots, patch, span, following, lead_fields, images):
    """Check if tissue beside a seated rim approached it while the layer was still."""
    prev, a, b, c = shots
    digit, sticker = span["finger"], span["sticker"]
    if any(sticker not in shot["edges"] for shot in (lead, prev, a, b, c)):
        return None
    body_motion = []
    for left, right in ((lead, prev), (prev, a)):
        row, other = left["row"], right["row"]
        common = row["body"].keys() & other["body"].keys()
        if len(common) < 2:
            return None
        body = np.median([np.subtract(other["body"][k], row["body"][k]) for k in common], axis=0)
        if np.linalg.norm(np.subtract(other["upper"][sticker], row["upper"][sticker])-body) > .07*row["pitch"]:
            return None
        body_motion.append(body)

    start = np.asarray(patch["start"], np.int32)
    xy = start.astype(np.float32)
    middle = np.asarray(patch["end"], np.float32)
    end = middle + sample_surface(c["fields"][0], middle)
    prior = xy + sample_surface(a["fields"][1], xy)
    before = prior + sample_surface(lead_fields[1], prior)
    code = 1 + DIGITS.index(digit)
    pitch = a["row"]["pitch"] * a["scale"].mean()
    gap = sample_surface(a["edges"][sticker], xy)
    prior_gap = sample_surface(prev["edges"][sticker], prior)
    advance = sample_surface(lead["edges"][sticker], before) - prior_gap
    old_colors = sample_surface(prev["rgb"], prior).astype(np.float32)
    x, y = start.T
    at_rest = ((np.abs(old_colors-a["rgb"][y, x]).mean(1) < 18)
               & (np.linalg.norm(prior + sample_surface(a["fields"][0], prior) - xy, axis=1) < .8)
               & (np.linalg.norm(xy-prior-body_motion[1]*a["scale"], axis=1) < .07*pitch)
               & (sample_surface(prev["raw"], prior, cv2.INTER_NEAREST) == code)
               & (gap >= -.06) & (prior_gap >= -.06) & (prior_gap <= .47) & (gap <= prior_gap+.07))
    rim = at_rest & (gap <= .30)
    if not rim.any():
        return None
    # Only admit a narrow connected strip adjoining an actually observed rim.
    # Its interior needs a separate approach, hold and release into layer motion.
    valid = (at_rest & (gap <= .30 + 1.5/pitch) & (advance*pitch > .25)
             & (np.linalg.norm(before+sample_surface(lead_fields[0], before)-prior, axis=1) < .8)
             & (sample_surface(lead["raw"], before, cv2.INTER_NEAREST) == code)
             & (np.linalg.norm(end+sample_surface(c["fields"][1], end)-middle, axis=1) < .9)
             & (sample_surface(c["raw"], end, cv2.INTER_NEAREST) == code))
    mask = np.zeros(a["raw"].shape, np.uint8)
    mask[y[valid], x[valid]] = 1
    _, labels = cv2.connectedComponents(mask, connectivity=8)
    neighborhood = np.zeros_like(mask)
    neighborhood[y[rim], x[rim]] = 1
    touching = np.unique(labels[cv2.dilate(neighborhood, np.ones((3, 3), np.uint8)) != 0])
    best = None
    for component in touching[touching != 0]:
        ix = np.flatnonzero(labels[y, x] == component)
        if len(ix) < 5 or np.median(advance[ix])*pitch < .5:
            continue
        # Deduplicate rounded middle positions before comparing the two independent registrations.
        _, distinct = np.unique(np.rint(middle[ix]), axis=0, return_index=True)
        ix = ix[distinct]
        first = matching_witness_samples(span["start"], span["end"], dict(start=start[ix], end=end[ix]), mask.shape)
        last = matching_witness_samples(following["start"], following["end"],
                                       dict(start=np.rint(middle[ix]).astype(int), end=end[ix]), mask.shape)
        shared = len(np.intersect1d(first, last))
        if shared < 5:
            continue
        approach = native_tissue_motion(*images, body_motion[0], before[ix], prior[ix])
        if approach is None:
            continue
        chain = measured_pad_path((a, b, c), start[ix], middle[ix], end[ix], digit, sticker, "approach-seated-pad")
        if chain is not None and (best is None or len(ix) > best["seat"]["samples"]):
            touches_patch = cv2.dilate((labels == component).astype(np.uint8), np.ones((3, 3), np.uint8))
            rim_pixels = start[rim & (touches_patch[y, x] != 0)]
            chain.update(stickerRole="co-moving-reference", contactSticker=None, spanFrames=span["frames"],
                         seat=dict(frames=[prev["row"]["frame"], a["row"]["frame"]], samples=len(ix),
                                   approachFrames=[lead["row"]["frame"], prev["row"]["frame"]],
                                   medianAdvancePx=float(np.median(advance[ix])*pitch), nativeApproach=approach,
                                   rimPixels=rim_pixels.tolist(), sharedMotionSamples=shared,
                                   approachStart=before[ix].round(3).tolist(), approachEnd=prior[ix].round(3).tolist()))
            best = chain
    return best


def approach_candidates(window, directory, model, registration, shots, direct, span_votes, following):
    prev = shots[0]
    pairs = [(span, later) for span in span_votes for later in following
             if span["finger"] in direct and (span["finger"], span["sticker"]) == (later["finger"], later["sticker"])]
    lead_row = next((r for r in [*window["preFrames"], *window["frames"]] if r["frame"] == prev["row"]["frame"]-1), None)
    if not pairs or lead_row is None or not 0 < prev["row"]["ptsMs"]-lead_row["ptsMs"] <= window["maxGapMs"]:
        return {}
    lead = next(surface_frames(dict(window, frames=[lead_row]), directory, model, registration))
    if not np.array_equal(lead["scale"], prev["scale"]):
        return {}
    candidates = {}
    fields = registration.fields(lead["rgb"], prev["rgb"])
    images = [load_rgb(directory / f"{shot['row']['frame']:03d}.png") for shot in (lead, prev)]
    for span, later in pairs:
        digit = span["finger"]
        chain = approaching_pad(lead, shots, direct[digit], span, later, fields, images)
        if chain is not None and (digit not in candidates or candidates[digit]["strength"] < chain["strength"]):
            candidates[digit] = chain
    return candidates


def pad_push_decision(window, directory, model, registration, *, verify_trajectory=False):
    """Identify a distal pad before occlusion using its seat and two measured load intervals."""
    onset = window["turnOnset"]["frames"]
    audit = dict(onset=onset, directDigits=[], movingDigits=[], seatedDigits=[])
    if onset[1] != onset[0]+1:
        return None, audit
    first = onset[0]
    rows = [r for r in [*window["preFrames"], *window["frames"]] if first-1 <= r["frame"] <= first+2]
    if [r["frame"] for r in rows] != list(range(first-1, first+3)):
        return None, audit
    prev, a, b, c = surface_frames(dict(window, frames=rows), directory, model, registration)
    if any(s["fields"] is None for s in (a, b, c)):
        return None, audit
    direct = direct_identity_patches(a, b)
    audit["directDigits"] = sorted(direct)
    moving = pair_surfaces(a, b)
    audit["movingDigits"] = sorted({v["finger"] for v in moving})
    following = pair_surfaces(b, c)
    candidates = {}
    for vote in moving:
        digit = vote["finger"]
        patch = direct.get(digit)
        if not patch:
            continue
        pixels = set(map(tuple, patch["start"]))
        keep = np.array([tuple(point) in pixels for point in vote["start"]])
        if keep.sum() < 5:
            continue
        observed = dict(vote, start=vote["start"][keep], end=vote["end"][keep])
        witness = seated_before_push(prev, a, observed)
        if witness is None:
            continue
        seated, seat = witness
        observed.update(start=observed["start"][seated], end=observed["end"][seated])
        audit["seatedDigits"].append(digit)
        for later in following:
            if (later["finger"] != digit or later["sticker"] != vote["sticker"] or not same_patch(observed, later)
                    or observed["travel"]+later["travel"] < .23):
                continue
            chain = describe_chain([observed, later], "seated-pad-motion")
            chain.update(seat=seat, surfaceCalibration="distal-pad", stickerRole="co-moving-reference", contactSticker=None)
            if digit not in candidates or chain["strength"] > candidates[digit]["strength"]:
                candidates[digit] = chain
    if verify_trajectory:
        for anchor in following:
            digit = anchor["finger"]
            if digit in candidates or digit not in direct:
                continue
            chain = seated_onset_trajectory(prev, [a, b, c], anchor, direct[digit])
            if chain is not None:
                candidates[digit] = chain
                audit["seatedDigits"].append(digit)
    if verify_trajectory and not candidates and direct and following:
        # Independent start-to-end flow accumulates subpixel displacement
        # without using a later finger identity to fill a missing onset.
        span_votes = pair_surfaces(a, dict(c, fields=registration.fields(a["rgb"], c["rgb"])))
        for span in span_votes:
            digit = span["finger"]
            if digit not in direct:
                continue
            for later in following:
                chain = corroborated_pad_span(prev, (a, b, c), span, later, direct[digit])
                if chain is not None and (digit not in candidates or candidates[digit]["strength"] < chain["strength"]):
                    candidates[digit] = chain
        if not candidates:
            candidates = approach_candidates(window, directory, model, registration, (prev, a, b, c),
                                              direct, span_votes, following)
        audit["spanDigits"] = sorted(candidates)
        if any(d not in candidates for d in audit["seatedDigits"]):
            return None, audit
    audit["seatedDigits"] = sorted(set(audit["seatedDigits"]))
    if len(candidates) != 1:
        return None, audit
    digit, chain = next(iter(candidates.items()))
    if any(other != digit for other in audit["movingDigits"]):
        return None, audit
    for key in ("fingerSurfaceAudit", "dorsalSurfaceAudit"):
        if any(d != digit and f <= onset[1] for d, f in window.get(key, {}).get("firstMatchedFrame", {}).items()):
            return None, audit
    if verify_trajectory:
        images = [load_rgb(directory / f"{shot['row']['frame']:03d}.png") for shot in (a, b, c)]
        checks = []
        for index, (left, right, segment) in enumerate(zip((a, b), (b, c), chain["intervals"])):
            common = left["row"]["body"].keys() & right["row"]["body"].keys()
            body = np.median([np.subtract(right["row"]["body"][k], left["row"]["body"][k]) for k in common], axis=0)
            witness = native_tissue_motion(images[index], images[index+1], body, segment["start"], segment["end"])
            if witness is None:
                audit["unverifiedTissueMotion"] = segment["frames"]
                return None, audit
            checks.append(witness)
        chain["nativeTissueMotion"] = checks
    return dict(candidate=digit, evidence=chain["evidence"], alternatives=[chain]), audit


def pair_surfaces(a, b, *, audit=None):
    prev, row = a["row"], b["row"]
    common = prev["body"].keys() & row["body"].keys()
    shared_edges = a["edges"].keys() & b["edges"].keys()
    if audit is not None:
        audit.update(frames=[prev["frame"], row["frame"]], bodyTracks=len(common),
                     sharedStickerEdges=len(shared_edges), movingStickers=None,
                     registeredFingerPixels=None, registeredPixelsNearMovingSticker=None)
    if len(common) < 2 or not np.array_equal(a["scale"], b["scale"]):
        return []
    scale = a["scale"]
    body = np.median([np.subtract(row["body"][k], prev["body"][k]) for k in common], axis=0)*scale
    pitch = .5*(prev["pitch"]+row["pitch"])*scale.mean()
    forward, backward = b["fields"]
    y, x = np.mgrid[:forward.shape[0], :forward.shape[1]]
    xy = np.stack((x, y), axis=2).astype(np.float32) + forward

    def warp(values, method=cv2.INTER_LINEAR):
        return cv2.remap(values, xy, None, method)

    cycle = np.linalg.norm(forward+warp(backward), axis=2)
    color_error = np.abs(warp(b["rgb"]).astype(np.float32)-a["rgb"]).mean(2)
    target = warp(b["parts"], cv2.INTER_NEAREST)
    coherent = (target == a["parts"]) & (cycle < 1.) & (color_error < 20)
    if audit is not None:
        audit["movingStickers"] = 0
        finger_pixels = coherent & (target != 0)
        audit["registeredFingerPixels"] = int(finger_pixels.sum())
        near_moving = np.zeros_like(finger_pixels)
    motion = (forward-body)/pitch
    votes = []
    for sticker in sorted(shared_edges):
        layer = ((np.subtract(row["upper"][sticker], prev["upper"][sticker])*scale)-body)/pitch
        travel = np.linalg.norm(layer)
        if travel < .08:
            continue
        start = a["edges"][sticker]
        end = warp(b["edges"][sticker])
        contact = coherent & (start >= -.06) & (start <= .35) & (end >= -.06) & (end <= .35)
        if audit is not None:
            audit["movingStickers"] += 1
            near_moving |= contact & finger_pixels
        for label, digit in enumerate(DIGITS, 1):
            pixels = contact & (target == label)
            if np.count_nonzero(pixels) < 5:
                continue
            movements = motion[pixels]
            center = np.median(movements, axis=0)
            amplitude = np.linalg.norm(center)
            if amplitude < .09:
                continue
            alignment = np.dot(center, layer)/(amplitude*travel)
            error = np.linalg.norm(center-layer)
            scatter = np.median(np.linalg.norm(movements-center, axis=1))
            good = np.linalg.norm(movements-layer, axis=1) <= .20
            if alignment < .84 or error > .20 or scatter > .12 or good.mean() < .60 or good.sum() < 5:
                continue
            src = np.stack((x[pixels], y[pixels]), axis=1)[good]
            dst = xy[pixels][good]
            samples = len(src)
            strength = amplitude*alignment*min(1.,samples/12)/(1+3*error+np.median(np.maximum(start[pixels],end[pixels])))
            votes.append(dict(finger=digit, sticker=sticker, frames=[prev["frame"], row["frame"]],
                              strength=float(strength), travel=float(travel), error=float(error),
                              start=src, end=dst))
    if audit is not None:
        audit["registeredPixelsNearMovingSticker"] = int(near_moving.sum())
    return votes


def same_patch(first, second):
    if first["frames"][1] != second["frames"][0]:
        return False
    # The same tissue must persist at the shared frame; a different finger region can
    # independently pass near another side of this sticker.
    a = np.rint(first["end"]).astype(int)
    b = second["start"]
    h, w = SIZE[1], SIZE[0]
    mask = np.zeros((h, w), np.uint8)
    x, y = np.clip(a, (0, 0), (w-1, h-1)).T
    mask[y, x] = 1
    shared = cv2.dilate(mask, np.ones((3, 3), np.uint8))[b[:, 1], b[:, 0]].sum()
    return shared >= max(3, .25*min(len(a), len(b)))


def stabilize(shots, i, grid, *, preserve_edges=False):
    current = shots[i]
    counts = np.zeros((*current["raw"].shape, 5), np.uint8)
    for step in (-1, 1):
        pos = grid.copy()
        valid = np.ones(pos.shape[:2], bool)
        for offset in range(1, 4):
            j = i+step*offset
            if not 0 <= j < len(shots):
                break
            fields = shots[max(j, j-step)]["fields"]
            forward, backward = fields if step == 1 else fields[::-1]
            delta = cv2.remap(forward, pos, None, cv2.INTER_LINEAR)
            pos += delta
            cycle = delta+cv2.remap(backward, pos, None, cv2.INTER_LINEAR)
            rgb = cv2.remap(shots[j]["rgb"], pos, None, cv2.INTER_LINEAR)
            valid &= (np.linalg.norm(cycle, axis=2) < .9) & (np.abs(rgb.astype(np.float32)-current["rgb"]).mean(2) < 20)
            labels = cv2.remap(shots[j]["raw"], pos, None, cv2.INTER_NEAREST)
            for code in range(1, 5):
                counts[:, :, code] += valid & (labels == code)
    peak = counts.max(2)
    total = counts.sum(2)
    skin = tip_features(current["rgb"])[:, :, 0] > .30
    if preserve_edges:
        # Mixed sticker/skin colors at the border can fail the smoothed color test.
        # Only unanimous directly registered neighbors may recover that material.
        skin |= (peak == total) & (tip_features(current["rgb"], preserve_edges=True)[:, :, 0] > .30)
    fill = (current["raw"] == 0) & (peak >= 2) & (1.5*peak >= total) & skin
    return np.where(fill, counts.argmax(2), current["raw"]).astype(np.uint8)


def observed_surfaces(buffer, index, grid, check_material, *, preserve_edges=False):
    parts = stabilize(buffer, index, grid, preserve_edges=preserve_edges)
    shot = buffer[index]
    edges = shot["edges"]
    if check_material:
        # An RGB detection on the hand cannot independently establish contact.
        # Use the registered finger identities, including temporal support, to
        # remove purported stickers whose visible area mostly belongs to fingers.
        edges = {key: edge for key, edge in edges.items()
                 if (edge <= 0).any() and np.mean(parts[edge <= 0] != 0) < .5}
    return dict(shot, parts=parts, edges=edges)


def surface_frames(window, directory, model, registration):
    # Keep three neighbors on each side. Only directly registered labels can be
    # transported to another frame, so a recovered identity cannot seed itself.
    check_material = window.get("cubeGeometrySource") == "rgb-sticker-tracks"
    buffer, next_frame = [], 0
    for row in window["frames"]:
        rgb, size = image(directory/f"{row['frame']:03}.png")
        scale = np.asarray(SIZE)/size
        if buffer:
            last = buffer[-1]["row"]
            if (row["frame"] != last["frame"]+1 or not 0 < row["ptsMs"]-last["ptsMs"] <= window["maxGapMs"]
                    or not np.array_equal(buffer[-1]["scale"], scale)):
                while next_frame < len(buffer):
                    yield observed_surfaces(buffer, next_frame, model.grid, check_material)
                    next_frame += 1
                buffer, next_frame = [], 0
        buffer.append(dict(row=row, rgb=rgb, raw=model.predict(rgb, registration), scale=scale,
                           edges=sticker_edges(row, scale, rgb.shape[:2]),
                           fields=registration.fields(buffer[-1]["rgb"], rgb) if buffer else None))
        if len(buffer)-next_frame > 3:
            yield observed_surfaces(buffer, next_frame, model.grid, check_material)
            next_frame += 1
            if next_frame > 3:
                buffer.pop(0)
                next_frame -= 1
    while next_frame < len(buffer):
        yield observed_surfaces(buffer, next_frame, model.grid, check_material)
        next_frame += 1


def bridge_interval(first, last, middle, after):
    """Test the flow of the same tissue across one unconfirmed interval."""
    if (middle["row"]["frame"] != first["frames"][1] or after["row"]["frame"] != last["frames"][0]
            or after["fields"] is None or last["frames"][0] != first["frames"][1]+1):
        return False
    src = np.asarray(first["end"], np.float32)
    x,y = np.rint(src).astype(int).T
    h,w = middle["rgb"].shape[:2]
    ok = (x>=0) & (x<w) & (y>=0) & (y<h)
    src,x,y = src[ok],x[ok],y[ok]
    forward, backward = after["fields"]
    dst = src + forward[y,x]
    dx,dy = np.rint(dst).astype(int).T
    ok = (dx>=0) & (dx<w) & (dy>=0) & (dy<h)
    x,y,dx,dy,dst = x[ok],y[ok],dx[ok],dy[ok],dst[ok]
    sticker = first["sticker"]
    # Verify the shared sticker displacement even when its edge is ambiguous.
    if sticker not in middle["edges"] or sticker not in after["edges"]:
        return False
    layer = np.subtract(after["row"]["upper"][sticker], middle["row"]["upper"][sticker])*middle["scale"]
    pitch = middle["row"]["pitch"]*middle["scale"].mean()
    cycle = np.linalg.norm(forward[y,x]+backward[dy,dx],axis=1)
    color = np.abs(after["rgb"][dy,dx].astype(float)-middle["rgb"][y,x]).mean(1)
    ok = (cycle < 1) & (color < 20) & (np.linalg.norm(forward[y,x]-layer,axis=1) <= .18*pitch)
    if ok.sum() < max(4,.5*len(first["end"])):
        return False
    return same_patch(dict(frames=[first["frames"][1],last["frames"][0]], end=dst[ok]),last)


def follow_contact(anchor, a, b, *, backward):
    """Carry an observed contact patch across the adjacent exposure, in either direction."""
    if b["fields"] is None:
        return None
    src, dst = (b, a) if backward else (a, b)
    sticker, digit = anchor["sticker"], anchor["finger"]
    shared = anchor["frames"][0 if backward else 1]
    if (src["row"]["frame"] != shared or b["row"]["frame"] != a["row"]["frame"] + 1
            or sticker not in src["edges"] or sticker not in dst["edges"]):
        return None
    common = src["row"]["body"].keys() & dst["row"]["body"].keys()
    if len(common) < 2 or not np.array_equal(src["scale"], dst["scale"]):
        return None
    scale = src["scale"]
    pitch = .5*(src["row"]["pitch"]+dst["row"]["pitch"])*scale.mean()
    body = np.median([np.subtract(dst["row"]["body"][k], src["row"]["body"][k]) for k in common], axis=0)*scale
    layer = (np.subtract(dst["row"]["upper"][sticker], src["row"]["upper"][sticker])*scale-body)/pitch
    travel = np.linalg.norm(layer)
    if travel < .025:
        return None
    # Several source pixels can map to one destination pixel. Count distinct tissue
    # samples, with an explicit image-boundary check at both exposures.
    points = np.unique(np.rint(anchor["start" if backward else "end"]).astype(int), axis=0)
    h, w = src["parts"].shape

    def inside(xy):
        return ((xy >= 0) & (xy < (w, h))).all(axis=1)

    minimum_support = max(3, .5*len(points))
    points = points[inside(points)]
    if len(points) < 3:
        return None
    forward, reverse = b["fields"][::-1] if backward else b["fields"]
    x, y = points.T
    advected = points+forward[y, x]
    targets = np.rint(advected).astype(int)
    valid = inside(targets)
    x, y = x[valid], y[valid]
    tx, ty = targets[valid].T
    flow = forward[y, x]
    motion = (flow-body)/pitch
    amplitude = np.linalg.norm(motion, axis=1)
    error = np.linalg.norm(motion-layer, axis=1)
    align = motion @ layer / np.maximum(amplitude*travel, .000001)
    code = DIGITS.index(digit)+1
    near, far = src["edges"][sticker][y,x], dst["edges"][sticker][ty,tx]
    match = ((src["parts"][y,x] == code) & (dst["parts"][ty,tx] == code)
             & (np.linalg.norm(flow+reverse[ty,tx],axis=1) < .9)
             & (np.abs(src["rgb"][y,x].astype(float)-dst["rgb"][ty,tx]).mean(1) < 20)
             & (near >= -.06) & (near <= .35) & (far >= -.06) & (far <= .35)
             & (align >= .84) & (error <= .14) & (amplitude >= .45*travel) & (amplitude <= 1.8*travel))
    start = points[valid][match]
    end = advected[valid][match]
    support = min(len(start),len(np.unique(targets[match],axis=0)))
    if support < minimum_support:
        return None
    return dict(finger=digit, sticker=sticker, frames=[a["row"]["frame"], b["row"]["frame"]],
                start=targets[match] if backward else start, end=start if backward else end,
                strength=float(np.median(amplitude[match]*align[match])*min(1.,support/12)),
                travel=float(travel), error=float(np.median(error[match])))


def onset_extensions(anchors, a, b, onset, *, backward):
    for anchor in anchors:
        start = a["row"]["frame"] if backward else anchor["frames"][0]
        if not onset[0]-1 <= start <= onset[1]:
            continue
        extension = follow_contact(anchor, a, b, backward=backward)
        if extension is None:
            continue
        chain = [extension, anchor] if backward else [anchor, extension]
        if sum(v["travel"] for v in chain) >= .18 and sum(v["strength"] for v in chain) >= .09:
            yield chain, 0 if backward else 1


def sample_surface(field, xy, method=cv2.INTER_LINEAR):
    return cv2.remap(field, xy[:, None, :], None, method)[:, 0]


def onset_trajectory(shots, anchor, anchor_index):
    """Follow one connected patch through three RGB frames, including a measured contact."""
    digit, sticker = anchor["finger"], anchor["sticker"]
    frames = [s["row"]["frame"] for s in shots]
    if len(shots) != 3 or anchor_index not in (0, 1) or frames[anchor_index:anchor_index+2] != list(anchor["frames"]):
        return None
    first = shots[0]
    if any(sticker not in shot["edges"] or not np.array_equal(shot["scale"], first["scale"]) for shot in shots):
        return None
    common = sorted(set.intersection(*(set(shot["row"]["body"]) for shot in shots)))
    if len(common) < 2:
        return None
    edge = first["edges"][sticker]
    code = DIGITS.index(digit) + 1
    y, x = np.nonzero((first["parts"] == code) & (edge >= -.06) & (edge <= .35))
    if len(x) < 5:
        return None
    points = [np.column_stack((x, y)).astype(np.float32)]
    valid = np.ones(len(x), bool)
    motions, layers = [], []
    scale = first["scale"]
    pitch = np.mean([shot["row"]["pitch"] for shot in shots])*scale.mean()
    height, width = edge.shape

    for prev, curr in zip(shots, shots[1:]):
        if curr["fields"] is None or curr["row"]["frame"] != prev["row"]["frame"] + 1:
            return None
        body = np.median([np.subtract(curr["row"]["body"][k], prev["row"]["body"][k]) for k in common], axis=0)*scale
        layer = np.subtract(curr["row"]["upper"][sticker], prev["row"]["upper"][sticker])*scale-body
        length = np.linalg.norm(layer)
        if length < .02*pitch:
            return None
        fwd, rev = curr["fields"]
        src = points[-1]
        flow = sample_surface(fwd, src)
        dst = src + flow
        motion = flow-body
        amplitude = np.linalg.norm(motion, axis=1)
        distance = sample_surface(curr["edges"][sticker], dst)
        valid &= (((dst >= 0) & (dst <= (width-1, height-1))).all(1)
                  & (sample_surface(curr["parts"], dst, cv2.INTER_NEAREST) == code)
                  & (distance >= -.06) & (distance <= .35)
                  & (np.linalg.norm(flow+sample_surface(rev, dst), axis=1) < .9)
                  & (np.abs(sample_surface(curr["rgb"], dst).astype(float)-sample_surface(prev["rgb"], src)).mean(1) < 20))
        if length < 1.:
            # Raster sampling introduces a large angular error on a subpixel step.
            # Require a positive projection and bound the absolute residual in pixels.
            valid &= (np.sum(motion*layer, axis=1) >= .20*length**2) & (amplitude <= 1.9*length) & (np.linalg.norm(motion-layer, axis=1) <= .65)
        else:
            valid &= ((np.sum(motion*layer, axis=1) >= .82*amplitude*length) & (amplitude >= .36*length)
                      & (amplitude <= 1.9*length) & (np.linalg.norm(motion-layer, axis=1) <= .15*pitch))
        points.append(dst)
        layers.append(layer)
        motions.append(motion)
    net_layer = np.sum(layers, axis=0)
    travel = np.linalg.norm(net_layer)
    if travel < max(1.5,.15*pitch):
        return None
    net = np.sum(motions, axis=0)
    amplitude = np.linalg.norm(net, axis=1)
    valid &= ((np.sum(net*net_layer, axis=1) >= .84*amplitude*travel) & (amplitude >= .40*travel)
              & (amplitude <= 1.65*travel) & (np.linalg.norm(net-net_layer, axis=1) <= .16*pitch))
    # The material patch must overlap the independent pair at both of its endpoints.
    for xy, name in zip(points[anchor_index:anchor_index+2], ("start", "end")):
        mask = np.zeros((height, width), np.uint8)
        ax, ay = np.rint(anchor[name]).astype(int).T
        inside = (ax >= 0) & (ax < width) & (ay >= 0) & (ay < height)
        mask[ay[inside], ax[inside]] = 1
        neighborhood = cv2.dilate(mask, np.ones((3, 3), np.uint8))
        valid &= sample_surface(neighborhood, xy, cv2.INTER_NEAREST) != 0
    if valid.sum() < 5:
        return None
    mask = np.zeros((height, width), np.uint8)
    mask[y[valid], x[valid]] = 1
    _, labels, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    component = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
    selected = labels[y, x] == component
    support = min(len(np.unique(np.rint(xy[selected]).astype(int), axis=0)) for xy in points)
    if support < max(4, .4*len(anchor["start"])):
        return None
    chain = []
    for i, (prev, curr) in enumerate(zip(shots, shots[1:])):
        residual = np.linalg.norm(motions[i][selected]-layers[i], axis=1)
        amplitude = np.linalg.norm(motions[i][selected], axis=1)
        chain.append(dict(finger=digit, sticker=sticker, frames=[prev["row"]["frame"], curr["row"]["frame"]],
                          start=points[i][selected], end=points[i+1][selected], travel=float(np.linalg.norm(layers[i])/pitch),
                          error=float(np.median(residual)/pitch), strength=float(np.median(amplitude)/pitch)*min(1., support/12)))
    return chain


def describe_chain(chain, evidence):
    return dict(finger=chain[0]["finger"], sticker=chain[0]["sticker"],
                frames=[chain[0]["frames"][0],chain[-1]["frames"][1]], evidence=evidence,
                strength=sum(v["strength"] for v in chain), sampleSize=list(SIZE),
                intervals=[dict(frames=v["frames"], error=v["error"], start=v["start"].tolist(),
                                end=v["end"].round(3).tolist()) for v in chain])


def matching_witness_samples(start, end, vote, shape):
    """Find distinct witness pixels within 1.5 pixels at both exposures."""
    h, w = shape
    lookup = np.full((h, w), -1, np.int32)
    x, y = vote["start"].T
    lookup[y, x] = np.arange(len(x))
    # The witness starts on the integer image grid. A 4x4 neighborhood
    # includes every possible match without a full pairwise distance matrix.
    dy, dx = np.mgrid[-1:3, -1:3]
    offsets = np.column_stack((dx.ravel(), dy.ravel()))
    neighbors = np.floor(start).astype(int)[:, None, :] + offsets
    nx, ny = neighbors.transpose(2, 0, 1)
    indices = lookup[ny.clip(0, h-1), nx.clip(0, w-1)]
    valid = (nx >= 0) & (nx < w) & (ny >= 0) & (ny < h) & (indices >= 0)
    start_error = np.sum((start[:, None, :]-neighbors)**2, axis=2)
    end_error = np.sum((end[:, None, :]-vote["end"][indices])**2, axis=2)
    residual = np.where(valid, np.maximum(start_error, end_error), np.inf)
    # Assign each endpoint at most once. When two tracks converge on the
    # same pixel, a neighboring eligible sample can still corroborate either.
    rows, columns = np.nonzero(residual <= 1.5**2)
    used_tracks = set()
    witnesses = set()
    for i in np.argsort(residual[rows, columns], kind="stable"):
        row = rows[i]
        index = indices[row, columns[i]]
        if row not in used_tracks and index not in witnesses:
            used_tracks.add(row)
            witnesses.add(index)
    return np.asarray(sorted(witnesses), dtype=int)


def shared_pad_interval(first, second, pad):
    """Find a measured finger patch common to both registrations during the observed pad motion."""
    if first["sticker"] != pad["sticker"] or second["sticker"] != pad["sticker"]:
        return None
    if first["sampleSize"] != second["sampleSize"]:
        return None
    earlier = {tuple(v["frames"]): v for v in first["intervals"]}
    for v in second["intervals"]:
        start, end = v["frames"]
        u = earlier.get((start, end))
        if u is None or start < pad["frames"][0] or end > pad["frames"][1]:
            continue
        shape = tuple(first["sampleSize"][::-1])
        reference = dict(start=np.asarray(v["start"], dtype=int), end=np.asarray(v["end"]))
        shared = matching_witness_samples(np.asarray(u["start"]), np.asarray(u["end"]), reference, shape)
        if len(shared) < max(4, .5*min(len(v["start"]), len(u["start"]))):
            continue
        offset = start - pad["frames"][0]
        samples = pad["padSamples"]
        common = {key: pixels[shared] for key, pixels in reference.items()}
        hit = matching_witness_samples(np.asarray(samples[offset]), np.asarray(samples[offset+1]), common, shape)
        if len(hit) >= max(3, .5*len(samples[offset])):
            return dict(frames=[start, end], sharedSamples=len(shared), matchedPadSamples=len(hit))
    return None


def confirm_onset_patch(path, following):
    """Transport the onset tissue to a separate material match, across at most two intervening intervals."""
    finger = path[0]["finger"]
    frame = path[-1]["frames"][1]
    points = np.asarray(path[-1]["end"], np.float32)
    valid = np.ones(len(points), bool)
    minimum = max(4, .5*len(points))
    for prev, curr, votes in following:
        if (prev["row"]["frame"] != frame or curr["row"]["frame"] != frame+1
                or curr["fields"] is None or frame > path[-1]["frames"][1]+2):
            break
        forward, reverse = curr["fields"]
        flow = sample_surface(forward, points)
        end = points+flow
        h, w = curr["parts"].shape
        valid &= (((end >= 0) & (end <= (w-1, h-1))).all(1)
                  & (sample_surface(curr["parts"], end, cv2.INTER_NEAREST) == DIGITS.index(finger)+1)
                  & (np.linalg.norm(flow+sample_surface(reverse, end), axis=1) < .9)
                  & (np.abs(sample_surface(curr["rgb"], end).astype(float)-sample_surface(prev["rgb"], points)).mean(1) < 20))
        if valid.sum() < minimum:
            break
        for vote in votes:
            if vote["finger"] != finger:
                continue
            # Match both endpoints to the same independent flow sample. Require
            # distinct witness pixels so many converging tracks cannot cast extra votes.
            indexes = matching_witness_samples(points[valid], end[valid], vote, (h, w))
            if len(indexes) >= minimum:
                return dict(frames=vote["frames"], sticker=vote["sticker"],
                            start=vote["start"][indexes].tolist(), end=vote["end"][indexes].round(3).tolist())
        points, frame = end, frame+1
    return None


def select_onset_trajectory(segments, first_vote, onset):
    paths = []
    for i in range(len(segments)-2):
        first, middle, earlier = segments[i]
        _, last, later = segments[i+1]
        if first["row"]["frame"] > onset[1]:
            break
        shots = first, middle, last
        end = last["row"]["frame"]
        for index, anchors in enumerate((earlier, later)):
            for anchor in anchors:
                if any(digit != anchor["finger"] and start < end for digit, start in first_vote.items()):
                    continue
                path = onset_trajectory(shots, anchor, index)
                if path:
                    confirmation = confirm_onset_patch(path, segments[i+2:])
                    if confirmation:
                        paths.append((path, anchor["frames"], confirmation))
    if len({path[0]["finger"] for path, _, _ in paths}) != 1:
        return None
    path, frames, confirmation = max(paths, key=lambda entry: sum(v["strength"] for v in entry[0]))
    item = describe_chain(path, "onset-surface-trajectory")
    item.update(onsetFrames=onset, anchorInterval=frames, confirmation=confirmation,
                stickerRole="co-moving-reference", contactSticker=None)
    return item


def onset_witness(chain, segments, onset):
    """Tie a sustained measured chain to tissue seen moving at the turn onset."""
    first = chain[0]
    digit = first["finger"]
    if first["frames"][0] <= onset[1]:
        lead = first
    else:
        lead = next((v for _, _, votes in segments for v in votes
                     if v["finger"] == digit and onset[0] <= v["frames"][0] <= onset[1]
                     and same_patch(v, first)), None)
    if lead is None or not onset[0] <= lead["frames"][0] <= onset[1]:
        return None
    if chain[-1]["frames"][1] - lead["frames"][0] < 3:
        return None
    # Two independently measured intervals on another digit make the attribution
    # ambiguous even when its contact is weaker than the longest chain.
    previous = []
    for _, _, votes in segments:
        for v in votes:
            if (v["finger"] != digit and lead["frames"][0] <= v["frames"][1]
                    and v["frames"][0] < chain[-1]["frames"][1]
                    and any(u["finger"] == v["finger"] and same_patch(u, v) for u in previous)):
                return None
        previous = votes
    return describe_chain([lead], "measured-onset-surface")


def recover_edge_onset(segments, onset, late_chain, grid):
    """Look for an onset chain with a later independently matched interval on the same tissue."""
    shots = [segments[0][0], *(b for _, b, _ in segments)]
    if any(b["fields"] is None or b["row"]["frame"] != a["row"]["frame"]+1
           or not np.array_equal(a["scale"], b["scale"]) for a, b in zip(shots, shots[1:])):
        return None
    finger, sticker = late_chain[0]["finger"], late_chain[0]["sticker"]
    recovered = [observed_surfaces(shots, i, grid, True, preserve_edges=True) for i in range(len(shots))]
    chain = []
    for a, b, (_, _, original) in zip(recovered, recovered[1:], segments):
        votes = pair_surfaces(a, b)
        if any(v["finger"] != finger for v in [*votes, *original]):
            return None
        vote = next((v for v in votes if v["sticker"] == sticker), None)
        if vote is None:
            chain = []
            continue
        if not chain or not same_patch(chain[-1], vote):
            if vote["frames"][0] > onset[1]:
                return None
            chain = []
        chain.append(vote)
        if len(chain) < 3 or sum(v["travel"] for v in chain) < .23:
            continue
        for ref in original:
            if ref["sticker"] != sticker:
                continue
            shared = matching_witness_samples(vote["start"], vote["end"], ref, a["parts"].shape)
            if len(shared) >= max(4, .5*min(len(vote["start"]), len(ref["start"]))):
                result = describe_chain(chain, "edge-onset-surface")
                result.update(onsetFrames=onset, stickerRole="co-moving-reference", contactSticker=None,
                              confirmation=dict(frames=ref["frames"], sticker=sticker,
                                                start=ref["start"][shared].tolist(),
                                                end=ref["end"][shared].round(3).tolist()))
                return result
    return None


def contains_fragment(ring, polygons):
    """Match an observed sticker fragment to a slightly larger intact color component."""
    rounded = [np.rint(p).astype(np.int32) for p in polygons if len(p) >= 3]
    if not rounded:
        return False
    whole = np.rint(ring).astype(np.int32)
    wx, wy, ww, wh = cv2.boundingRect(whole)
    px, py, pw, ph = cv2.boundingRect(np.concatenate(rounded))
    if wx+ww <= px or px+pw <= wx or wy+wh <= py or py+ph <= wy:
        return False
    x, y, width, height = cv2.boundingRect(np.concatenate([whole, *rounded]))
    origin = np.int32([x, y])
    full = np.zeros((height, width), np.uint8)
    part = np.zeros_like(full)
    cv2.fillPoly(full, [whole-origin], 1)
    cv2.fillPoly(part, [p-origin for p in rounded], 1)
    area = part.sum()
    return area > 0 and full.sum() <= 2.5*area and (full & part).sum() >= .80*area


def fragment_candidates(rows, onset):
    for i, (a, b) in enumerate(zip(rows, rows[1:])):
        if not onset[1] < a["frame"] <= onset[1]+2:
            continue
        for finger in DIGITS:
            if (a["tipSupport"][finger] != "references"
                    or b["tipSupport"][finger] not in ("references", "reference-and-flow")):
                continue
            for sticker in sorted(set(a["tipContactStickers"][finger]) & set(b["tipContactStickers"][finger])):
                if all(sticker not in row["upper"] for row in rows if row["frame"] <= onset[1]):
                    yield i, finger, sticker


def covers_other_sticker(row, component, sticker):
    ring = np.asarray(component["ring"], np.float32)
    return any(cv2.pointPolygonTest(ring, tuple(xy), False) >= 0
               for group in (row["upper"], row["body"]) for key, xy in group.items() if key != sticker)


def fragment_chain(shots, original, tracks, key, index, finger, sticker, onset):
    chain = []
    for j in range(index):
        a, b = shots[j:j+2]
        if any(v["finger"] != finger for v in original[j]):
            return None
        pair = []
        for shot, component in zip((a, b), (tracks[j][key], tracks[j+1][key])):
            row = dict(shot["row"], upper={sticker: component["xy"]},
                       upperContours={sticker: [component["ring"]]})
            edges = sticker_edges(row, shot["scale"], shot["parts"].shape)
            inside = edges[sticker] <= 0
            if not inside.any() or np.mean(shot["parts"][inside] != 0) >= .5:
                return None
            pair.append(dict(shot, row=row, edges=edges))
        votes = pair_surfaces(*pair)
        if any(v["finger"] != finger for v in votes):
            return None
        if not votes:
            chain = []
            continue
        vote = votes[0]
        if not chain or not same_patch(chain[-1], vote):
            if vote["frames"][0] > onset[1]:
                return None
            chain = []
        chain.append(vote)
    if len(chain) < 2 or sum(v["travel"] for v in chain) < .23:
        return None
    following = [(shots[j], shots[j+1], [v for v in original[j] if v["sticker"] == sticker])
                 for j in range(index, len(original))]
    witness = confirm_onset_patch(chain, following)
    if witness is None:
        return None
    item = describe_chain(chain, "recovered-sticker-contour")
    item.update(onsetFrames=onset, confirmation=witness, anchorInterval=[shots[index]["row"]["frame"],
                shots[index+1]["row"]["frame"]], stickerRole="co-moving-reference", contactSticker=None)
    return item


def recover_fragment_contact(window, directory, model, registration):
    from sticker_onset import track_clip

    onset = window["turnOnset"]["frames"]
    rows = [r for r in window["frames"] if onset[0] <= r["frame"] <= onset[1]+5]
    candidates = list(fragment_candidates(rows, onset))
    if not candidates or any(b["frame"] != a["frame"]+1 or not 0 < b["ptsMs"]-a["ptsMs"] <= window["maxGapMs"]
                             for a,b in zip(rows, rows[1:])):
        return None
    tracks = track_clip(rows, directory, window["maxGapMs"], intact=True)
    # Use the original registration and measured sticker intervals as witnesses.
    shots = []
    for shot in surface_frames(window, directory, model, registration):
        if shot["row"]["frame"] > rows[-1]["frame"]:
            break
        if shot["row"]["frame"] >= rows[0]["frame"]:
            shots.append(shot)
    if any(s["fields"] is None for s in shots[1:]):
        return None
    original = [pair_surfaces(a,b) for a,b in zip(shots, shots[1:])]
    matches = []
    for i, finger, sticker in candidates:
        keys = set.intersection(*(set(t) for t in tracks[:i+2]))
        keys = [k for k in keys if all(contains_fragment(tracks[j][k]["ring"], rows[j]["upperContours"][sticker])
                                      for j in (i, i+1))]
        if len(keys) != 1:
            continue
        key = keys[0]
        if any(covers_other_sticker(rows[j], tracks[j][key], sticker) for j in range(i+2)):
            continue
        item = fragment_chain(shots, original, tracks, key, i, finger, sticker, onset)
        if item:
            matches.append((item, key, i))
    if len(matches) != 1:
        return None
    item, key, i = matches[0]
    # Keep the observed and recovered contours independently addressable in the replay.
    reference = "contour-" + item["sticker"]
    for row, track in zip(rows[:i+2], tracks):
        row["upper"][reference] = track[key]["xy"].tolist()
        row["upperContours"][reference] = [track[key]["ring"].tolist()]
    item["sticker"] = reference
    return item


def surface_decision(window, directory, model, registration):
    previous = None
    chains, best = {}, {}
    singles, first_vote = {}, {}
    onset = (window or {}).get("turnOnset", {}).get("frames")
    onset_chains = []
    extensions = []
    trace_patch = (onset and window.get("boundary") == "coarse"
                   and window.get("cubeGeometrySource") == "rgb-sticker-tracks")
    # Cache only the onset and the short confirmation horizon for the supplemental bank.
    onset_segments = []
    check_trajectory = trace_patch and getattr(model, "verify_local_support", False)
    older_votes, last_votes, bridge_shots = [], [], None
    audit = {"matchedPairs": 0, "persistentContacts": 0, "firstMatchedFrame": first_vote}
    for shot in surface_frames(window, directory, model, registration):
        if previous is not None:
            votes = []
            if shot["fields"] is not None:
                dorsal = getattr(model, "audit_direct_identity", False)
                if onset and (window.get("handCrop") or dorsal) and onset[0] <= previous["row"]["frame"] < onset[1]:
                    pair_audit = {}
                    votes = pair_surfaces(previous, shot, audit=pair_audit)
                    if dorsal:
                        pair_audit["directPatches"] = direct_identity_patches(previous, shot)
                        pair_audit["sampleSize"] = list(SIZE)
                    audit.setdefault("onsetPairs", []).append(pair_audit)
                else:
                    votes = pair_surfaces(previous, shot)
            if check_trajectory and onset[0] <= previous["row"]["frame"] <= onset[1]+4:
                onset_segments.append((previous, shot, votes))
            if trace_patch and bridge_shots is not None:
                extensions.extend(onset_extensions(votes, *bridge_shots, onset, backward=True))
                extensions.extend(onset_extensions(last_votes, previous, shot, onset, backward=False))
            next_chains = {}
            for vote in votes:
                digit, sticker = vote["finger"], vote["sticker"]
                first_vote.setdefault(digit, vote["frames"][0])
                key = (digit, sticker)
                prior = chains.get(key, [])
                chain = prior + [vote] if prior and same_patch(prior[-1], vote) else [vote]
                next_chains[key] = chain[-4:]
                if onset:
                    if len(chain) >= 2 and onset[0]-1 <= chain[0]["frames"][0] <= onset[1]+1:
                        onset_chains.append((chain[-4:], "onset-surface-contact"))
                    if bridge_shots is not None:
                        for earlier in older_votes:
                            if (earlier["finger"] == digit and earlier["sticker"] == sticker
                                    and onset[0]-1 <= earlier["frames"][0] <= onset[1]+1
                                    and bridge_interval(earlier, vote, *bridge_shots)):
                                onset_chains.append(([earlier,vote], "inferred-one-interval"))
                audit["matchedPairs"] += 1
                singles[digit] = max(singles.get(digit, 0), vote["strength"])
                if len(chain) < 2 or sum(u["travel"] for u in chain[-4:]) < .23:
                    continue
                strength = sum(u["strength"] for u in chain[-4:])
                audit["persistentContacts"] += 1
                if digit not in best or strength > best[digit][0]:
                    best[digit] = (strength, next_chains[key])
            chains = next_chains
            older_votes, last_votes = last_votes, votes
            bridge_shots = previous, shot
        previous = shot
    ranked = sorted(best, key=lambda d: best[d][0], reverse=True)
    candidates = []
    for digit in ranked:
        strength, chain = best[digit]
        candidates.append(describe_chain(chain, "registered-finger-surface"))
    winner, ambiguous = None, False
    if ranked:
        digit = ranked[0]
        rival = max([v for d,v in singles.items() if d != digit] + [best[d][0] for d in ranked[1:]], default=0.)
        if best[digit][0] > .15:
            ambiguous = best[digit][0] <= 1.5*rival
            winner = None if ambiguous else digit
    late = winner is not None and onset and candidates[0]["frames"][0] > onset[1]+1
    if onset and (winner is None or (late and window.get("boundary") == "coarse")):
        strong = [(c, kind) for c,kind in onset_chains
                  if sum(v["strength"] for v in c) > .15 and sum(v["travel"] for v in c) >= .23
                  and all(f == c[0]["finger"] or start > c[-1]["frames"][1] for f,start in first_vote.items())]
        if strong:
            chain,kind = max(strong,key=lambda entry:sum(v["strength"] for v in entry[0]))
            item = describe_chain(chain,kind)
            item["onsetFrames"] = onset
            if kind == "inferred-one-interval":
                item["inferredInterval"] = [chain[0]["frames"][1],chain[1]["frames"][0]]
            return dict(candidate=item["finger"], evidence=kind, alternatives=[item], audit=audit)
    if winner is None and not ambiguous and extensions:
        supported = [(chain, traced) for chain, traced in extensions
                     if all(digit == chain[0]["finger"] or start >= chain[-1]["frames"][1]
                            for digit, start in first_vote.items())]
        if len({chain[0]["finger"] for chain, _ in supported}) == 1:
            chain, traced = max(supported, key=lambda entry: sum(v["strength"] for v in entry[0]))
            item = describe_chain(chain, "tracked-onset-surface")
            # The tracked tile can be on the adjoining face of the moving cubie.
            item["stickerRole"] = "co-moving-reference"
            item["contactSticker"] = None
            item["trackedInterval"] = chain[traced]["frames"]
            item["anchorInterval"] = chain[1-traced]["frames"]
            item["onsetFrames"] = onset
            return dict(candidate=item["finger"], evidence=item["evidence"], alternatives=[item], audit=audit)
    if onset_segments and not ambiguous and (winner is None or late):
        item = select_onset_trajectory(onset_segments, first_vote, onset)
        if item:
            return dict(candidate=item["finger"], evidence=item["evidence"], alternatives=[item], audit=audit)
    if late and onset_segments:
        item = recover_edge_onset(onset_segments, onset, best[winner][1], model.grid)
        if item:
            return dict(candidate=winner, evidence=item["evidence"], alternatives=[item], audit=audit)
    if winner and onset_segments and not late:
        witness = onset_witness(best[winner][1], onset_segments, onset)
        if witness:
            candidates[0]["measuredOnset"] = witness
    return dict(candidate=winner, evidence="registered-finger-surface" if winner else "ambiguous" if ambiguous else "unknown",
                alternatives=candidates, audit=audit)
