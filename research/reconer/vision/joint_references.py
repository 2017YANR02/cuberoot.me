"""Verify palm and distal landmarks by registering labeled RGB views to the observed frame."""
import hashlib

import cv2
import numpy as np

from synthetic_fingers import FlowRegistration, HAND_POINTS, descriptor, paired_view, read, read_points

SIZE = (180, 120)
# Thumb articulation has different landmarks. Keep the other detector's thumb outputs.
TARGETS = [(s, j) for s in range(2) for j in range(4, 20)
           if j % 4 == 0 or (s == 0 and j % 4 == 2)]


def signature(rgb):
    small = cv2.resize(rgb, (120, 80), interpolation=cv2.INTER_AREA)
    return descriptor(small)


def lower_cube_colors(rgb):
    # This cue only selects a screen-side reference pool. No sticker IDs, camera
    # metadata, or expected turn sequence are used during inference.
    height, width = rgb.shape[:2]
    region = rgb[height//2:height*11//16, width*13//36:width*23//36]
    hue, saturation, value = cv2.split(cv2.cvtColor(region, cv2.COLOR_RGB2HSV))
    saturated = (saturation > 105) & (value > 40)
    histogram, _ = np.histogram(hue[saturated], bins=18, range=(0, 180))
    return histogram.astype(np.float32)/hue.size


def cube_signature(rgb):
    """Coarse view cue from the central cube edges and sticker saturation."""
    h, w = rgb.shape[:2]
    center = rgb[h//5:h*4//5, w//3:w*2//3]
    hsv = cv2.cvtColor(cv2.GaussianBlur(center, (3, 3), .8), cv2.COLOR_RGB2HSV).astype(np.float32)
    saturation = hsv[:, :, 1]/255
    value = hsv[:, :, 2]/255
    features = np.stack((np.clip(saturation*2-.5, 0, 1), np.clip((1-saturation)*value*2-.8, 0, 1),
                         np.clip(1.4-value*4, 0, 1)), axis=-1)
    return cv2.resize(features, (24, 24), interpolation=cv2.INTER_AREA).ravel()


def hand_signature(rgb, left_half):
    # Preserve where the palm sits relative to the frame. Suppress cube color
    # differences between a hand and its anatomical mirror.
    width = rgb.shape[1]
    span = round(width*.65)
    region = rgb[:, :span] if left_half else rgb[:, -span:]
    smooth = cv2.GaussianBlur(region, (5, 5), 1.3)
    color = cv2.cvtColor(smooth, cv2.COLOR_RGB2YCrCb).astype(np.float32)
    skin = np.exp(-((color[:, :, 1]-149)/17)**2 - ((color[:, :, 2]-111)/18)**2)
    gray = color[:, :, 0]/128.
    edge = np.abs(cv2.Sobel(gray, cv2.CV_32F, 1, 0)) + np.abs(cv2.Sobel(gray, cv2.CV_32F, 0, 1))
    features = np.stack((skin, skin*gray, np.minimum(edge, 2.)), axis=-1)
    return cv2.resize(features, (30, 28), interpolation=cv2.INTER_AREA).ravel()


def attach(args, *, fingertips=False):
    from joint_crops import load_rgb

    with np.load(args.base_model, allow_pickle=False) as data:
        expected = 3 if fingertips else 1
        if int(data["version"]) != expected or "box_bias" not in data:
            raise ValueError(f"Expected a v{expected} crop model")
        result = dict(data)
    groups, views = set(result["groups"]), set(result["views"])
    hashes = set(result["fingerprints"])
    images, poses, source_views, seen = [], [], [], set()
    by_view, placements = {}, {}
    for window in read(args.windows):
        if window["boundary"] != "synthetic":
            raise ValueError("Expected synthetic training windows")
        view = paired_view(window)
        camera = str(window.get("cameraGroup", view)) if fingertips else view
        if placements.setdefault(view, camera) != camera:
            raise ValueError("A training view must have a consistent cameraGroup")
        groups.add(window["group"])
        views.add(view)
        directory = args.paired / view
        if view not in by_view:
            by_view[view] = {r["frame"]: r for r in read(directory/"labels.json")}
        rows = window["frames"]
        for i in np.linspace(0, len(rows)-1, min(len(rows), args.samples), dtype=int):
            f = rows[i]["frame"]
            if (view, f) in seen:
                continue
            if len(images) >= 640:
                raise ValueError("Pilot capacity is 640 RGB reference frames")
            seen.add((view, f))
            rgb = load_rgb(directory/f"{f:03}.png")
            hashes.add(hashlib.sha256(rgb).hexdigest())
            points = read_points(by_view[view][f], HAND_POINTS).reshape(2, 20, 3)
            if fingertips and (not np.isfinite(points).all() or not np.isin(points[:, :, 2], (-1, 0, 1)).all()):
                raise ValueError("Expected finite fingertip reference coordinates and three-state visibility")
            points[:, :, :2] *= np.array(SIZE) / rgb.shape[1::-1]
            poses.append(points)
            images.append(cv2.resize(rgb, SIZE, interpolation=cv2.INTER_AREA))
            source_views.append(camera)
    if len(images) < 3:
        raise ValueError("Need at least three reference images")
    prefix = "tip_" if fingertips else "ref_"
    result.update({prefix+"images": np.stack(images), prefix+"poses": np.stack(poses),
                   prefix+"views": source_views, prefix+"descriptors": np.stack([signature(im) for im in images])})
    result.update(version=4 if fingertips else 2, groups=sorted(groups), views=sorted(views),
                  fingerprints=sorted(hashes))
    with args.model.open("xb") as output:
        np.savez_compressed(output, **result)


def consensus(proposals):
    """Select a cluster of visible, individually verified correspondences."""
    if len(proposals) < 2:
        return None
    xy = np.array([p[0] for p in proposals])
    weights = np.array([p[1] for p in proposals])
    visible = np.array([p[2] == 1 for p in proposals])
    if visible.sum() < 2:
        return None
    distances = np.linalg.norm(xy[:, None] - xy[None, :], axis=2)
    neighbors = distances <= 3.2
    support = neighbors * (weights*visible)
    mask = neighbors[np.argmax(support.sum(axis=1))] & visible
    if mask.sum() < 2 or weights[mask].sum() < .50*weights.sum():
        return None
    return np.average(xy[mask], axis=0, weights=weights[mask])


def palm_features(rgb):
    small = cv2.resize(rgb, (120, 80), interpolation=cv2.INTER_AREA)
    smooth = cv2.GaussianBlur(small, (3, 3), .8)
    ycc = cv2.cvtColor(smooth, cv2.COLOR_RGB2YCrCb).astype(np.float32)
    luminance = ycc[:, :, 0]/128
    chroma = np.clip((ycc[:, :, 1]-ycc[:, :, 2])/36., 0, 1)
    features = np.stack((chroma, luminance, chroma*luminance), axis=-1)
    return cv2.copyMakeBorder(features, 24, 24, 24, 24, cv2.BORDER_REPLICATE)


def match_palm_region(reference, target, xy):
    # 31x31 patch at half resolution keeps both the knuckle and nearby silhouette.
    # Padded sampling also allows a root to approach the image edge.
    x, y = np.rint(xy).astype(int)
    u, v = x+24, y+24
    template = reference[v-15:v+16, u-15:u+16]
    region = target[v-24:v+25, u-24:u+25]
    loss = cv2.matchTemplate(region, template, cv2.TM_SQDIFF) / template.size
    dy, dx = np.mgrid[:loss.shape[0], :loss.shape[1]]-9
    loss += .00009*(dx**2+dy**2)
    index = np.unravel_index(loss.argmin(), loss.shape)
    return float(loss[index]), np.array([x+dx[index], y+dy[index]])*1.5


def align_palm(reference, target, center, point):
    """Refine the matched center with a bounded affine fit to nearby skin and contours."""
    # target and template are centered separately, so the starting warp is identity.
    start = tuple(map(float, center+24))
    end = tuple(map(float, point/1.5+24))
    def patch(image, xy):
        region = cv2.getRectSubPix(image, (45, 45), xy)
        return np.ascontiguousarray(.55*region[:, :, 2] + .45*region[:, :, 1])
    fixed, moving = patch(reference, start), patch(target, end)
    initial = np.eye(2, 3, dtype=np.float32)
    try:
        corr, warp = cv2.findTransformECC(fixed, moving, initial, cv2.MOTION_AFFINE,
                                          (cv2.TERM_CRITERIA_COUNT | cv2.TERM_CRITERIA_EPS, 35, .001))
    except cv2.error:
        return point
    if not np.isfinite(corr) or not np.isfinite(warp).all():
        return point
    scales = np.linalg.svd(warp[:, :2], compute_uv=False)
    delta = warp.dot(np.array([22., 22., 1.])) - 22.
    refined = point + 1.5*delta
    if (corr >= .75 and scales.min() >= .7 and scales.max() <= 1.45 and
            np.linalg.det(warp[:, :2]) > 0 and np.linalg.norm(delta) <= 7 and
            np.all(refined >= 0) and np.all(refined < SIZE)):
        return refined
    return point


class HandPanels:
    def __init__(self, images, poses, views, descriptors):
        self.images = images
        self.poses = poses
        self.views = views
        self.descriptors = descriptors
        normal_half = np.median(self.poses[:, :, [4, 8, 12, 16], 0], axis=2) < SIZE[0]/2
        self.left_half = normal_half
        self.cube_colors = np.stack([lower_cube_colors(im) for im in self.images])
        self.cube_cues = np.stack([[cube_signature(im), cube_signature(im[:, ::-1])] for im in self.images])
        self.panels = {}
        for side in range(2):
            for left_half in (False, True):
                features, refs = [], []
                for flip in (False, True):
                    original_side = 1-side if flip else side
                    for k in np.flatnonzero((normal_half[:, original_side] ^ flip) == left_half):
                        im = self.images[k][:, ::-1] if flip else self.images[k]
                        features.append(hand_signature(im, left_half))
                        refs.append((k, flip, original_side))
                self.panels[side, left_half] = np.array(features), refs

    def neighbors(self, rgb, distances):
        camera_distances = ((self.cube_cues-cube_signature(rgb))**2).mean(axis=2)
        side_cost = ((self.cube_colors-lower_cube_colors(rgb))**2).sum(1) + .08*distances
        side_refs = side_cost.argsort(kind="stable")[:9]
        for side in range(2):
            screen_left = np.mean(self.left_half[side_refs, side]) > .5
            features, refs = self.panels[side, screen_left]
            if not refs:
                continue
            diff = ((features-hand_signature(rgb, screen_left))**2).mean(1)
            diff += .55*np.array([camera_distances[k, int(flip)] for k, flip, _ in refs])
            order = diff.argsort(kind="stable")
            yield side, refs, order, diff


class JointReferences(HandPanels):
    def __init__(self, data):
        super().__init__(data["ref_images"], data["ref_poses"], data["ref_views"], data["ref_descriptors"])
        self.registration = FlowRegistration()
        self.palms = [palm_features(rgb) for rgb in self.images]

    def registered_points(self, frame):
        rgb = cv2.resize(frame, SIZE, interpolation=cv2.INTER_AREA)
        distances = ((self.descriptors-signature(rgb))**2).mean(1)
        chosen = []
        counts = {}
        for k in distances.argsort(kind="stable"):
            view = self.views[k]
            if counts.get(view, 0) == 4:
                continue
            chosen.append(k)
            counts[view] = counts.get(view, 0) + 1
            if len(chosen) == 12:
                break
        bandwidth = max(.02, float(distances[chosen].max()-distances[chosen].min())/2)
        votes = {key: [] for key in TARGETS}
        for k in chosen:
            source = self.images[k]
            forward, reverse = self.registration.fields(source, rgb)
            prior = np.exp(-(distances[k]-distances[chosen[0]])/bandwidth)
            for key in TARGETS:
                x, y, visibility = self.poses[k][key]
                xy = np.array([x, y])
                target = self.registration.transfer(xy, source, rgb, forward, reverse)
                if target is None:
                    continue
                # Surrounding surface appearance checks the local neighborhood, including
                # the palm when a projected MCP falls on low-texture skin.
                src_patch = cv2.getRectSubPix(source, (9, 9), tuple(map(float, xy)))
                dst_patch = cv2.getRectSubPix(rgb, (9, 9), tuple(map(float, target)))
                error = np.abs(src_patch.astype(np.float32)-dst_patch).mean()
                weight = float(prior*np.exp(-error/15.))
                votes[key].append((target, weight, visibility))
        points = {key: p for key in TARGETS if (p := consensus(votes[key])) is not None}
        target = palm_features(rgb)
        for side, refs, order, diff in self.neighbors(rgb, distances):
            for j in range(4, 20, 4):
                position, obscured = self.palm_match(j, refs, order, diff, target)
                if position is not None:
                    points[side, j] = position
                elif obscured:
                    points.pop((side, j), None)
        return {key: point*np.array(frame.shape[1::-1])/SIZE for key, point in points.items()}

    def palm_match(self, j, refs, order, distances, target):
        candidates = {0: [], 1: []}
        seen = set()
        for i in order:
            k, flipped, original_side = refs[i]
            x, y, visible = self.poses[k, original_side, j]
            if visible < 0 or len(candidates[visible]) >= 12:
                continue
            xy = np.array([SIZE[0]-1-x if flipped else x, y])*2/3
            if not (0 <= xy[0] < 120 and 0 <= xy[1] < 80):
                continue
            # Repeated frames from a stationary support hand are one observation.
            key = (self.views[k], flipped, *np.rint(xy/2), visible)
            if key in seen:
                continue
            seen.add(key)
            reference = self.palms[k][:, ::-1] if flipped else self.palms[k]
            loss, point = match_palm_region(reference, target, xy)
            # The same displacement should also make the attached phalanges look
            # plausible. This prevents a smooth patch of another finger voting alone.
            shift = point*(2/3)-xy
            errors = []
            for offset in (1, 2, 3):
                px, py = self.poses[k, original_side, j+offset, :2]
                center = np.array([SIZE[0]-1-px if flipped else px, py])*2/3
                dest = center+shift
                if np.all(center >= 0) and np.all(center < [120, 80]) and np.all(dest >= 0) and np.all(dest < [120, 80]):
                    template = cv2.getRectSubPix(reference, (15, 15), tuple(map(float, center+24)))
                    region = cv2.getRectSubPix(target, (27, 27), tuple(map(float, dest+24)))
                    errors.append(cv2.matchTemplate(region, template, cv2.TM_SQDIFF).min()/template.size)
            if errors:
                loss += .6*float(np.mean(errors))
            if np.all(point >= 0) and np.all(point < SIZE):
                candidates[visible].append((loss+.08*distances[i], point, k, flipped, xy))
            if all(len(c) >= 12 for c in candidates.values()):
                break
        if not candidates[0] or len(candidates[1]) < 2:
            return None, False
        hidden = min(row[0] for row in candidates[0])
        positive = sorted(candidates[1], key=lambda row: row[0])
        cost, point, k, flipped, xy = positive[0]
        corroborated = any(np.linalg.norm(other-point) <= 4 and score <= hidden
                           for score, other, *_ in positive[1:])
        if cost < .75*hidden or (cost < .94*hidden and corroborated):
            reference = self.palms[k][:, ::-1] if flipped else self.palms[k]
            return align_palm(reference, target, xy, point), False
        return None, hidden < .80*cost


class RootVisibility:
    """Check a reported non-thumb MCP against independently labeled camera placements."""

    def __init__(self, data):
        self.hands = data["mcp_hands"]
        self.cubes = data["mcp_cubes"]
        self.states = data["mcp_states"]
        self.cameras = data["mcp_cameras"]

    @staticmethod
    def veto(order, costs, states, cameras):
        hidden, visible = costs[states == 0], costs[states == 1]
        if not len(hidden) or not len(visible):
            return False
        # A similar visible pose protects the candidate. Outside the calibrated
        # appearance range there is too little evidence to overturn the detector.
        if hidden.min() > .12 or hidden.min() >= .65 * visible.min():
            return False
        seen = set()
        negatives = 0
        for i in order:
            if costs[i] > .16:
                break
            if states[i] < 0 or cameras[i] in seen:
                continue
            seen.add(cameras[i])
            negatives += int(states[i] == 0)
            if len(seen) == 5:
                return negatives >= 4
        return False

    def verify(self, frame, points, states):
        rgb = cv2.resize(frame, SIZE, interpolation=cv2.INTER_AREA)
        cube = .6 * ((self.cubes - cube_signature(rgb))**2).mean(axis=1)
        for side in range(2):
            comparisons = {}
            for finger in range(4):
                index = side*20 + (finger+1)*4
                if points[index] is None:
                    continue
                screen_left = points[index][0] < frame.shape[1]/2
                if screen_left not in comparisons:
                    hand = hand_signature(rgb, screen_left)
                    costs = cube + ((self.hands[:, side] - hand)**2).mean(axis=1)
                    comparisons[screen_left] = costs.argsort(kind="stable"), costs
                order, costs = comparisons[screen_left]
                if self.veto(order, costs, self.states[:, side, finger], self.cameras):
                    points[index] = None
                    # Appearance provides grounds to withdraw the point, not a depth observation.
                    states[index] = "unknown"


def attach_root_visibility(args):
    from joint_crops import load_rgb

    with np.load(args.base_model, allow_pickle=False) as data:
        if int(data["version"]) != 2 or "ref_poses" not in data:
            raise ValueError("MCP visibility calibration requires a v2 joint reference model")
        result = dict(data)
    groups, views, hashes = (set(result[key]) for key in ("groups", "views", "fingerprints"))
    hands, cubes, states, cameras = [], [], [], []
    by_view, seen, placements = {}, set(), {}
    for window in read(args.windows):
        view = paired_view(window)
        camera = str(window.get("cameraGroup", view))
        if placements.setdefault(view, camera) != camera:
            raise ValueError("A training view must have a consistent cameraGroup")
        if window["boundary"] != "synthetic":
            raise ValueError("Expected labeled synthetic windows for MCP calibration")
        groups.add(window["group"])
        views.add(view)
        directory = args.paired / view
        if view not in by_view:
            by_view[view] = {r["frame"]: r["hands"] for r in read(directory/"labels.json")}
        frames = window["frames"]
        for i in np.linspace(0, len(frames)-1, min(len(frames), args.samples), dtype=int):
            f = frames[i]["frame"]
            if (view, f) in seen:
                continue
            if len(seen) >= 640:
                raise ValueError("Pilot capacity is 640 MCP calibration frames")
            seen.add((view, f))
            rgb = load_rgb(directory/f"{f:03}.png")
            hashes.add(hashlib.sha256(rgb).hexdigest())
            small = cv2.resize(rgb, SIZE, interpolation=cv2.INTER_AREA)
            roots = np.array([by_view[view][f][side][5::4] for side in ("L", "R")])
            screen_left = np.median(roots[:, :, 0], axis=1) < rgb.shape[1]/2
            hands.append([hand_signature(small, half) for half in screen_left])
            cubes.append(cube_signature(small))
            labels = roots[:, :, 2]
            if labels.shape != (2, 4) or not np.isin(labels, [-1, 0, 1]).all():
                raise ValueError("Expected four three-state MCP labels per hand")
            states.append(labels.astype(np.int8))
            cameras.append(camera)
    if len(set(cameras)) < 5:
        raise ValueError("Need at least five distinct camera placements for MCP calibration")
    result.update(version=3, mcp_hands=np.stack(hands), mcp_cubes=np.stack(cubes),
                  mcp_states=np.stack(states), mcp_cameras=cameras,
                  views=sorted(views), groups=sorted(groups), fingerprints=sorted(hashes))
    with args.model.open("xb") as output:
        np.savez_compressed(output, **result)
