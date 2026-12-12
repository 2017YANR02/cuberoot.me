"""Short, RGB-only contact tracks on visible distal skin and rotating sticker corners."""
import cv2
import numpy as np

from opening_templates import pad_comotion


def body_transform(before, after, xy, dst, pitch):
    """Verify rigid reference motion independently of the moving corner cluster."""
    keys = sorted(before.keys() & after.keys())
    if len(keys)>=2:
        anchors = np.float32([before[k] for k in keys])
        targets = np.float32([after[k] for k in keys])
        fit, inliers = cv2.estimateAffinePartial2D(anchors, targets, method=cv2.RANSAC,
                                                   ransacReprojThreshold=.055*pitch)
        if fit is not None:
            good = anchors[inliers.ravel().astype(bool)]
            distances = np.linalg.norm(xy[:,None]-good[None,:],axis=2)
            error = np.linalg.norm(dst - (xy @ fit[:,:2].T + fit[:,2]),axis=1)
            witnesses = xy[(distances.min(axis=1) > .55*pitch) & (error < .045*pitch)]
            if (len(good)>=2 and np.linalg.norm(np.ptp(good,axis=0))>.6*pitch and len(witnesses)>=3
                    and cv2.contourArea(cv2.convexHull(np.vstack([good,witnesses])))>.5*pitch**2):
                return fit, good
    # Several corners on the stationary part can survive colour-ID swaps.
    slow = np.linalg.norm(dst-xy,axis=1) < .055*pitch
    if slow.sum()<8:
        return None
    fit, inliers = cv2.estimateAffinePartial2D(xy[slow],dst[slow],method=cv2.RANSAC,
                                               ransacReprojThreshold=.035*pitch)
    if fit is None or inliers.sum()<8:
        return None
    good = xy[slow][inliers.ravel().astype(bool)]
    if cv2.contourArea(cv2.convexHull(good)) < pitch**2:
        return None
    return fit, good


def sticker_corner_motion(rgb, next_rgb, a, b, scale):
    tracks, speed, _ = sticker_corner_rotation(rgb, next_rgb, a, b, scale)
    return tracks, speed


def sticker_corner_rotation(rgb, next_rgb, a, b, scale):
    """Fit body motion from persistent stickers, then verify a separate moving patch group."""
    pitch = max(1., a['pitch'])
    units = pitch * np.mean(scale)
    empty = (np.empty((0, 2)), np.empty((0, 2)), np.zeros(2), units)
    centers = np.int32(list(a['observedStickerCenters'].values()))
    if len(centers)<3:
        return empty, None, 0
    roi = np.zeros(rgb.shape[:2], np.uint8)
    cv2.fillConvexPoly(roi, cv2.convexHull(centers), 1)
    radius = max(1, round(.65*pitch))
    roi = cv2.dilate(roi, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*radius+1,)*2))
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    # Require a coloured sticker patch. Avoid unsaturated skin and dark background.
    mask = (hsv[:,:,1] > 110) & (hsv[:,:,2] > 42) & ((hsv[:,:,0] > 34) | (hsv[:,:,1] > 155))
    mask = cv2.dilate(np.uint8(mask), np.ones((3,3), np.uint8)) & roi
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    after = cv2.cvtColor(next_rgb, cv2.COLOR_RGB2GRAY)
    points = cv2.goodFeaturesToTrack(gray, 140, .012, max(2., .17*pitch), mask=mask, blockSize=3)
    if points is None or len(points) < 8:
        return empty, None, 0
    lk = dict(winSize=(11,11), maxLevel=2)
    q, ok, _ = cv2.calcOpticalFlowPyrLK(gray, after, points, None, **lk)
    back, seen, _ = cv2.calcOpticalFlowPyrLK(after, gray, q, None, **lk)
    reliable = (ok & seen).ravel().astype(bool) & (np.linalg.norm(back-points,axis=2).ravel() < .065*pitch)
    xy, dst = points[reliable,0], q[reliable,0]
    if len(xy) < 8:
        return empty, None, 0
    reference = body_transform(a['body'], b['body'], xy, dst, pitch)
    if reference is None:
        return empty, None, 0
    body, good = reference
    movement = dst - (xy @ body[:,:2].T + body[:,2])
    speeds = np.linalg.norm(movement, axis=1)/pitch
    active = speeds > .045
    if active.sum() < 5:
        return empty, (0. if np.percentile(speeds,90) < .045 else None), 0
    src, velocity = xy[active], movement[active]
    rotation, belongs = cv2.estimateAffine2D(src, src+velocity, method=cv2.RANSAC,
                                             ransacReprojThreshold=.055*pitch, maxIters=400)
    if rotation is None or belongs.sum() < max(5,.5*len(src)):
        return empty, None, 0
    keep = belongs.ravel().astype(bool)
    src = src[keep]
    # A translated edge or a line of finger highlights cannot establish layer rotation.
    if (cv2.contourArea(cv2.convexHull(src)) < .65*pitch**2 or
            abs(rotation[1,0]-rotation[0,1]) < .035 or
            not .75 < np.linalg.det(rotation[:,:2]) < 1.25):
        return empty, None, 0
    shift = np.median(good @ body[:,:2].T + body[:,2] - good, axis=0) * scale
    raw = (dst-xy)[active][keep] * scale
    tracks = src*scale, raw-shift, shift, units
    return tracks, float(np.median(speeds[active][keep])), int(np.sign(rotation[1,0]-rotation[0,1]))


def reversed_layers(layers):
    return [(xy + velocity + shift, -velocity, -shift, pitch)
            for xy, velocity, shift, pitch in reversed(layers)]


def layer_velocity_map(layer):
    """Interpolate angular motion in a bounded neighborhood of measured layer tracks."""
    xy, velocity, _, pitch = layer
    if len(xy) < 5:
        return None
    xy = np.float32(xy)
    fit, inliers = cv2.estimateAffine2D(xy, np.float32(xy+velocity), method=cv2.RANSAC,
                                       ransacReprojThreshold=.055*pitch, maxIters=400)
    if fit is None or inliers.sum()<max(5,.65*len(xy)):
        return None
    hull = cv2.convexHull(xy[inliers.ravel().astype(bool)])
    if (cv2.contourArea(hull)<.65*pitch**2 or abs(fit[1,0]-fit[0,1])<.035
            or not .75 < np.linalg.det(fit[:,:2]) < 1.25):
        return None
    fit[:,:2] -= np.eye(2)
    return fit, hull


def recovered_contact(obs, start, query, bank, chosen, weights, grid, dis):
    """Localize each candidate and its adjacent finger at load and after reappearance."""
    if 'surface_tracks' not in obs:
        layers = [c if len(c[0]) else n if len(n[0]) else upper for c,n,upper in
                  zip(obs['corner_layer'], obs['neighbor_layer'], obs['local_layer'])]
        reverse = reversed_layers(layers)
        obs['surface_tracks'] = (
            dict(registration=obs['registration'],skin_maps=obs['skin_maps'],local_layer=layers,
                 layer_maps=[layer_velocity_map(row) for row in layers]),
            dict(registration=obs['registration'][::-1],skin_maps=obs['skin_maps'][::-1],local_layer=reverse,
                 layer_maps=[layer_velocity_map(row) for row in reverse]))
    forward, backward = obs['surface_tracks']
    layers = forward['local_layer']
    contact = []
    for phase, offset in ((1, 0), (2, 2), (3, 5)):
        frame = min(start + offset, len(layers))
        sites = bank['contact_sites'][chosen, :, phase-1]
        mapped = np.full_like(sites, -20.)
        for j, group in enumerate(chosen):
            for digit in range(4):
                points = sites[j,digit].astype(int)
                valid = (points[:,:,0] >= 0) & (points[:,:,1] >= 0)
                if not valid.any():
                    continue
                # Per-hypothesis alignment only places skin seeds. Identity is
                # judged by measured motion, never by this warp's residual.
                flow = dis.calc(bank['images'][group,digit,phase], query[phase], None)
                x, y = points[valid].T
                mapped[j,digit][valid] = (grid+flow)[y,x]
        points = mapped.reshape(-1,2)
        votes = pad_comotion(forward, frame, points).reshape(*sites.shape[:-1])
        if offset:
            reverse = pad_comotion(backward, len(layers)-frame, points).reshape(votes.shape)
            votes = np.maximum(votes, reverse)
        contact.append(votes.max(axis=-1))
    per_view = np.max(contact, axis=0)  # camera x proposed driver x [active, adjacent]
    mean = np.average(per_view, axis=0, weights=weights)
    # Require two reference cameras to place a supported surface, even if
    # other references to an occluded fingertip provide no usable seeds.
    cameras = bank['cameras'][chosen]
    by_camera = np.array([per_view[cameras == camera].max(axis=0) for camera in np.unique(cameras)])
    agreement = np.sort(by_camera, axis=0)[-2] if len(by_camera)>=2 else np.zeros_like(mean)
    return np.column_stack([mean, mean[:,0]-mean[:,1], agreement]), agreement[:,0]


def resolve_opposite_hand(driver, digits, ballots, threshold, margin, *, occluded_review=None):
    """Arbitrate sustained disagreement at a separately observed layer onset."""
    if driver is None or ballots is None:
        return driver
    scores, contacts = ballots
    for i in range(len(scores)-2):
        window = scores[i:i+3]
        ranks = np.argsort(-window,axis=1)
        candidate = ranks[0,0]
        digit = digits[candidate]
        if digit[0]==driver[0] or not np.all(ranks[:,0]==candidate):
            continue
        leads = window[:,candidate] - window[np.arange(3),ranks[:,1]]
        if np.min(window[:,candidate]) < max(.75,threshold-.05) or np.min(leads)<margin:
            continue
        # Visible motion must also be witnessed at the nominated finger by
        # different reference cameras on adjacent launch hypotheses.
        contact = contacts[i:i+3,candidate] >= .75
        if np.any(contact[:-1] & contact[1:]):
            return digit
        if occluded_review is not None and occluded_review(candidate):
            return digit
        return None
    return driver
