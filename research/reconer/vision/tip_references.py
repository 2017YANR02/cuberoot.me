"""Localize index and middle fingertips using labeled distal phalanges in Blender RGB."""
import cv2
import numpy as np

from joint_references import HandPanels, SIZE, signature


def tip_features(rgb, *, preserve_edges=False):
    smooth = cv2.bilateralFilter(rgb, 5, 20, 2) if preserve_edges else cv2.GaussianBlur(rgb, (3, 3), .8)
    y, cr, cb = cv2.split(cv2.cvtColor(smooth, cv2.COLOR_RGB2YCrCb).astype(np.float32))
    skin = np.exp(-((cr-149)/16)**2 - ((cb-111)/20)**2)
    return np.stack((skin, skin*y/180, y/255), axis=2)


def patch_match(source, target, source_xy, target_xy, radius, search, penalty):
    """Fit a local translation with a small cost for a large displacement."""
    template = cv2.getRectSubPix(source, (2*radius+1,)*2, tuple(map(float, source_xy)))
    region = cv2.getRectSubPix(target, (2*(radius+search)+1,)*2, tuple(map(float, target_xy)))
    loss = cv2.matchTemplate(region, template, cv2.TM_SQDIFF) / template.size
    dy, dx = np.mgrid[-search:search+1, -search:search+1]
    loss += penalty*(dx**2 + dy**2)
    row, col = np.unravel_index(loss.argmin(), loss.shape)
    return target_xy + [col-search, row-search], float(loss[row, col])


def supported_tip(proposals):
    visible = sorted((p for p in proposals if p[2] == 1), key=lambda p: p[0])
    hidden = [p[0] for p in proposals if p[2] == 0]
    if len(visible) < 2 or not hidden:
        return None
    limit = min(hidden)
    for cost, point, _, _ in visible[:3]:
        if cost >= limit:
            break
        votes = {}
        for loss, other, _, view in visible:
            if loss >= limit or loss > cost*1.9+.002:
                break
            if view not in votes and np.linalg.norm(point-other) <= 3.4:
                votes[view] = (other, 1/(loss+.003)**2)
        if len(votes) >= 2:
            points, weights = zip(*votes.values())
            return np.average(points, axis=0, weights=weights)
    return None


def tracked_tip(proposals, projected, flow_size):
    """A verified temporal match may resolve one otherwise ambiguous frame."""
    scale = np.asarray(flow_size) / SIZE
    nearby = [p for p in proposals if np.linalg.norm(p[1]*scale-projected) < 2.6]
    visible = [p for p in nearby if p[2] == 1]
    hidden = [p[0] for p in proposals if p[2] == 0]
    if not visible or not hidden:
        return None
    cost, point, _, _ = min(visible, key=lambda p: p[0])
    if cost > 1.35*min(hidden) or any(p[2] != 1 and p[0] <= cost for p in nearby):
        return None
    return point*scale


class TipReferences(HandPanels):
    def __init__(self, data):
        def combined(key):
            return np.concatenate((data["ref_"+key], data["tip_"+key]))
        # Each additional calibration placement can contain several motions of both hands.
        cameras = np.concatenate((np.char.add("base/", data["ref_views"]),
                                  np.char.add("cal/", data["tip_views"])))
        super().__init__(combined("images"), combined("poses"), cameras, combined("descriptors"))
        self.fields = [tip_features(im) for im in self.images]

    def match(self, field, joint, refs, order, distances):
        seen, proposals = set(), []
        counts = [0, 0]
        for i in order:
            k, flip, side = refs[i]
            visible = int(self.poses[k, side, joint, 2])
            if visible < 0 or counts[visible] >= 20:
                continue
            dip, tip = self.poses[k, side, joint-1:joint+1, :2].copy()
            if flip:
                dip[0], tip[0] = SIZE[0]-1-dip[0], SIZE[0]-1-tip[0]
            center = tip + .4*(dip-tip)
            if not np.all((center >= 0) & (center < np.array(SIZE)-1)) or not np.all((tip >= 0) & (tip < SIZE)):
                continue
            key = (self.views[k], flip, *np.rint(tip/2), visible)
            if key in seen:
                continue
            seen.add(key)
            source = self.fields[k][:, ::-1] if flip else self.fields[k]
            anchor, context = patch_match(source, field, center, center, 14, 12, .00009)
            point, local = patch_match(source, field, tip, tip+(anchor-center), 7, 5, .00035)
            if np.all((point >= 0) & (point < np.array(SIZE)-1)):
                proposals.append((local+.65*context+.11*distances[i], point, visible, self.views[k]))
                counts[visible] += 1
            if min(counts) == 20:
                break
        return proposals

    def locate(self, frame, points, states, candidates=None):
        rgb = cv2.resize(frame, SIZE, interpolation=cv2.INTER_AREA)
        field = tip_features(rgb)
        distances = ((self.descriptors-signature(rgb))**2).mean(1)
        # A missing side or ambiguous match cannot authorize contact via an older crop peak.
        for side in range(2):
            for joint in (7, 11):
                points[side*20+joint], states[side*20+joint] = None, "unknown"
        for side, refs, order, diff in self.neighbors(rgb, distances):
            for joint in (7, 11):
                proposals = self.match(field, joint, refs, order, diff)
                if candidates is not None:
                    digit = ("L", "R")[side] + str(joint//4 + 1)
                    candidates[digit] = proposals
                xy = supported_tip(proposals)
                if xy is not None:
                    points[side*20+joint] = (xy*np.array(frame.shape[1::-1])/SIZE).round(3).tolist()
                    states[side*20+joint] = "visible"
