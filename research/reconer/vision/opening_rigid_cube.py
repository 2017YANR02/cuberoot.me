"""Verify an unchanged, visible cube state before withdrawing a weak opening."""

import cv2
import numpy as np


def sticker_patches(image, center, pitch):
    """Find bright sticker interiors bounded by dark plastic, including dim hues."""
    h, w = image.shape[:2]
    x, y = np.maximum(0, np.floor(center-6*pitch)).astype(int)
    right, bottom = np.minimum([w, h], np.ceil(center+6*pitch)).astype(int)
    crop = image[y:bottom, x:right]
    detector = cv2.MSER_create(5, max(16, int(.065*pitch**2)), int(5*pitch**2), .20, .3)
    patches = []
    centers = []
    for channel in [cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY), *cv2.split(crop)]:
        regions, _ = detector.detectRegions(channel)
        for region in regions:
            hull = cv2.convexHull(region)
            area = cv2.contourArea(hull)
            if not area or abs(area-len(region)) > .18*area:
                continue
            quad = cv2.approxPolyDP(hull, .045*cv2.arcLength(hull, True), True)[:, 0]
            if len(quad) != 4 or cv2.contourArea(quad) < .84*area:
                continue
            quad = (quad + [x, y]).astype(np.float32)
            point = quad.mean(axis=0)
            if any(np.linalg.norm(point-c) < .23*np.sqrt(area) for c in centers):
                continue
            patches.append(quad)
            centers.append(point)
            if len(patches) > 96:
                return []
    return patches


def samples(image, points):
    x, y = points.round().astype(int).transpose(2, 0, 1)
    return image[y.clip(0, image.shape[0]-1), x.clip(0, image.shape[1]-1)].astype(float)


def static_stickers(images, patches, center, pitch):
    patches = [q for q in patches if np.linalg.norm(q.mean(axis=0)-center) < 3.6*pitch
               and .35*pitch < np.sqrt(cv2.contourArea(q)) < 2.35*pitch]
    if len(patches) < 8:
        return False
    centers = np.array([q.mean(axis=0) for q in patches])
    if min(np.ptp(centers, axis=0)) < 2*pitch:
        return False
    h, w = images[0].shape[:2]
    x, y = np.maximum(0, (center-5.3*pitch).astype(int))
    right, bottom = np.minimum([w, h], (center+5.3*pitch).astype(int))
    unit = np.float32([[0, 0], [1, 0], [1, 1], [0, 1]])
    interior = np.float32([[i, j] for i in (.12, .35, .65, .88) for j in (.12, .35, .65, .88)])
    quads = np.float32(patches) - np.float32([x, y])
    pts = np.array([cv2.perspectiveTransform(interior[None], cv2.getPerspectiveTransform(unit, q))[0] for q in quads])
    corners = quads.reshape(-1, 2)
    base = cv2.cvtColor(images[0][y:bottom, x:right], cv2.COLOR_BGR2Lab)
    if (pts < 0).any() or (pts >= np.array(base.shape[1::-1])-1).any():
        return False
    original = samples(base, pts)
    palette = np.median(original, axis=1)
    if np.ptp(palette[:, 1:], axis=0).min() < 25:
        return False
    for image in images[1:]:
        lab = cv2.cvtColor(image[y:bottom, x:right], cv2.COLOR_BGR2Lab)
        tracked, flags, _ = cv2.calcOpticalFlowPyrLK(base, lab, corners, None, winSize=(17, 17), maxLevel=3)
        valid = flags.ravel().astype(bool)
        if valid.sum() < 12:
            return False
        fit, support = cv2.estimateAffinePartial2D(corners[valid], tracked[valid], ransacReprojThreshold=1.6)
        if fit is None or support.sum() < 12:
            return False
        dest = pts @ fit[:, :2].T + fit[:, 2]
        if ((dest < 0).any() or (dest >= np.array(lab.shape[1::-1])-1).any()
                or np.linalg.norm(dest-pts, axis=2).max() > .7*pitch):
            return False
        errors = np.linalg.norm(samples(lab, dest)-original, axis=2)
        if np.percentile(errors, 70, axis=1).max() > 30:
            return False
    return True


# Coordinates are measured in cubies. Face zero anchors the initial planar fit.
_GRID = np.indices((3, 3)).transpose(1, 2, 0).reshape(9, 2)[:, ::-1].astype(float)-1
_FACES = np.float64([[[x, y, 0] for x, y in _GRID],
                     [[x, -1.5, z+1.5] for x, z in _GRID], [[x, 1.5, z+1.5] for x, z in _GRID],
                     [[-1.5, y, z+1.5] for y, z in _GRID], [[1.5, y, z+1.5] for y, z in _GRID],
                     [[x, y, 3] for x, y in _GRID]])
_NORMALS = np.float64([[0, 0, -1], [0, -1, 0], [0, 1, 0], [-1, 0, 0], [1, 0, 0], [0, 0, 1]])


def face_samples(x, y):
    return _FACES + x*(_FACES[:, 2:3]-_FACES[:, 0:1])/2 + y*(_FACES[:, 6:7]-_FACES[:, 0:1])/2


def project(points, pose, camera):
    xy, _ = cv2.projectPoints(points.reshape(-1, 3), pose[:3], pose[3:], camera, None)
    return xy.reshape(*points.shape[:-1], 2)


def visibility(pose):
    eye = -cv2.Rodrigues(pose[:3])[0].T @ pose[3:]
    delta = eye-_FACES.mean(axis=1)
    return np.sum(delta*_NORMALS, axis=1) / np.maximum(np.linalg.norm(delta, axis=1), 1e-6)


def initial_pose(image, patches, camera):
    if len(patches) < 8:
        return None
    points = np.array([q.mean(axis=0) for q in patches])
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    best, best_score = None, 0
    tried = set()
    for q in patches:
        basis = np.array([q[1]-q[0]+q[2]-q[3], q[3]-q[0]+q[2]-q[1]])*.565
        pitch = np.linalg.norm(basis, axis=1).min()
        for offset in _GRID:
            guess = (_GRID-offset) @ basis + q.mean(axis=0)
            dist = np.linalg.norm(guess[:, None]-points, axis=2)
            ids = dist.argmin(axis=1)
            keep = dist.min(axis=1) < .37*pitch
            if keep.sum() < 7 or len(set(ids[keep])) != keep.sum():
                continue
            homography, _ = cv2.findHomography(_GRID[keep], points[ids[keep]])
            if homography is None:
                continue
            grid = cv2.perspectiveTransform(_GRID[None], homography)[0]
            distances = np.linalg.norm(grid[:, None]-points, axis=2)
            ids = distances.argmin(axis=1)
            keep = distances.min(axis=1) < .27*pitch
            key = frozenset(ids[keep])
            if keep.sum() < 8 or len(key) != keep.sum() or key in tried:
                continue
            tried.add(key)
            homography, _ = cv2.findHomography(_GRID[keep], points[ids[keep]], 0)
            if homography is None:
                continue
            grid = cv2.perspectiveTransform(_GRID[None], homography)[0]
            for ordered in (grid, grid.reshape(3, 3, 2)[:, ::-1].reshape(9, 2)):
                ok, rot, trans = cv2.solvePnP(_FACES[0], ordered, camera, None)
                if not ok:
                    continue
                pose = np.r_[rot.ravel(), trans.ravel()]
                faces = visibility(pose) > .18
                if trans[2, 0] < 3 or not faces[0] or faces.sum() < 2:
                    continue
                centers = project(_FACES[faces], pose, camera)
                h, w = gray.shape
                if ((centers < 0) | (centers >= [w, h])).any():
                    continue
                intensities = samples(gray, centers)
                score = sum(np.count_nonzero(intensities-samples(gray, project(face_samples(u, v)[faces], pose, camera)) > 18)
                            for u, v in ((-.5, 0), (.5, 0), (0, -.5), (0, .5)))
                if score > best_score:
                    best, best_score = pose, score
    return best if best_score >= 36 else None


def next_pose(first, second, pose, camera):
    faces = visibility(pose) > .10
    if not faces.any():
        return None
    sites = np.concatenate([face_samples(u, v)[faces].reshape(-1, 3)
                            for u, v in ((-.42, -.42), (.42, -.42), (-.42, .42), (.42, .42), (0, 0))])
    xy = project(sites, pose, camera).astype('float32')
    opts = dict(winSize=(19, 19), maxLevel=4)
    dst, seen, _ = cv2.calcOpticalFlowPyrLK(first, second, xy, None, **opts)
    back, valid, _ = cv2.calcOpticalFlowPyrLK(second, first, dst, None, **opts)
    keep = (seen & valid).ravel().astype(bool) & (np.linalg.norm(back-xy, axis=1) < 2)
    if keep.sum() < 12:
        return None
    ok, r, t, support = cv2.solvePnPRansac(sites[keep], dst[keep], camera, None, pose[:3].copy(), pose[3:].copy(),
                                            True, iterationsCount=60, reprojectionError=2.8)
    return np.r_[r.ravel(), t.ravel()] if ok and len(support) >= 10 and t.ravel()[2] > 3 else None


def face_colors(image, pose, camera):
    points = [project(face_samples(u, v), pose, camera) for u, v in ((0, 0), (.18, 0), (-.18, 0), (0, .18), (0, -.18))]
    colors = np.median([samples(image, xy) for xy in points], axis=0)
    valid = np.all([(xy >= 0) & (xy < np.array(image.shape[1::-1])-1) for xy in points], axis=(0, 3))
    return colors/(colors.max(axis=2, keepdims=True)+1), valid


def same_cube_through_pickup(images, patches):
    if len(images) < 3:
        return False
    h, w = images[0].shape[:2]
    camera = np.float64([[w, 0, w/2], [0, w, h/2], [0, 0, 1]])
    pose = initial_pose(images[0], patches, camera)
    if pose is None:
        return False
    reference, inside = face_colors(images[0], pose, camera)
    anchor_faces = visibility(pose) > .18
    prior = cv2.cvtColor(images[0], cv2.COLOR_BGR2Lab)
    prior_conflicts = np.zeros((6, 9), bool)
    for image in images[1:]:
        lab = cv2.cvtColor(image, cv2.COLOR_BGR2Lab)
        pose = next_pose(prior, lab, pose, camera)
        if pose is None:
            return False
        colors, valid = face_colors(image, pose, camera)
        active = anchor_faces & (visibility(pose) > .15)
        valid &= inside & active[:, None]
        error = np.linalg.norm(colors-reference, axis=2)
        agreeing = valid & (error < .37)
        hsv = cv2.cvtColor((colors*255).astype('uint8'), cv2.COLOR_BGR2HSV)
        hue, sat = hsv[:, :, 0], hsv[:, :, 1]
        conflict = valid & (error > .48) & (sat > 100) & ((hue < 5) | (hue > 26))
        if (agreeing.sum(axis=1).max() < 6 or (conflict.sum(axis=1) >= 3).any()
                or ((prior_conflicts & conflict).sum(axis=1) >= 2).any()):
            return False
        prior, prior_conflicts = lab, conflict
    # Require both originally visible faces to be observable again. This prevents
    # one held face alone from certifying the state of a hidden turning layer.
    return np.count_nonzero(agreeing.sum(axis=1) >= 4) >= 2
