"""Link a moving sticker and its contacting pad to the hand seen before launch."""
from functools import lru_cache

import cv2
import numpy as np

from joint_crops import load_rgb
from opening_occluded_contact import tracked_joints
from opening_precontact import DIGITS, chain, native_proposals, rim_contact_context, rim_drivers, upper_travel


def physical_digit(crop, label, view, size):
    """A crop can lose chirality. Match its actual phalanges to the full hand."""
    distal = chain(crop, label, size)[1:]
    if not np.isfinite(distal).all():
        return None
    scale = max(2., np.mean(np.linalg.norm(np.diff(distal, axis=0), axis=1)))
    distances = []
    for digit in DIGITS:
        joints = chain(view, digit, size)[1:]
        if np.isfinite(joints).all():
            distances.append((np.mean(np.linalg.norm(distal-joints, axis=1))/scale, digit))
    if len(distances) < 2:
        return None
    distances.sort()
    error, digit = distances[0]
    if digit[1] == label[1] and error < .7 and distances[1][0] > error+.45:
        return digit
    return None


def anatomical_track(views, grays, key, label, first, last, size):
    """Bridge obscured joints only while the same distal chain remains trackable."""
    identities = set()
    anchored = []
    starting_pad = None
    previous = None
    last_visible = None
    for i in range(first, last+1):
        pose = views[i].get(key, {})
        joints = chain(pose, label, size)[1:]
        if not np.isfinite(joints).all():
            if i == first or i == last or i-last_visible > 1:
                return None
            continue
        identity = physical_digit(pose, label, views[i].get('original', {}), size)
        if identity:
            identities.add(identity)
            anchored.append(i)
        if previous is not None:
            scale = np.mean(np.linalg.norm(np.diff(previous, axis=0), axis=1))
            matched = tracked_joints(grays[last_visible], grays[i], previous[None], joints[None], max(2, .55*scale))
            if matched.sum() < 2:
                return None
        pad = .7*joints[-1]+.3*joints[-2]
        if starting_pad is None:
            starting_pad = pad
        previous = joints
        last_visible = i
    if len(identities) != 1 or len(anchored) < 2 or anchored[0] > first+1:
        return None
    return identities.pop(), starting_pad, pad


def relative_pad_motion(context, first, end, pad_before, pad_after):
    """Subtract held-body motion across the approach, in sticker spacings."""
    pair = context(first, end)
    if pair is not None:
        body, pitch = pair[:2]
        held = body[:,:2]@pad_before + body[:,2]
    else:
        held = pad_before
        for step in range(first, end):
            adjacent = context(step, step+1)
            if adjacent is None:
                return None
            body, pitch = adjacent[:2]
            held = body[:,:2]@held + body[:,2]
    return (pad_after-held)/pitch


def pad_witnesses(frames, views, travel, anchor):
    size = np.array(frames[0].shape[1::-1])
    grays = [cv2.cvtColor(frame, cv2.COLOR_RGB2GRAY) for frame in frames]

    @lru_cache(None)
    def context(i, j):
        return rim_contact_context(frames[i], frames[j])

    witnesses = {}
    for i in range(max(1, anchor-3), min(len(frames)-1, anchor+9)):
        if travel[i] is None or travel[i] < .025:
            continue
        for end in range(i+1, min(i+3, len(frames))):
            contact = context(i, end)
            if contact is None:
                continue
            for key, pose in views[i].items():
                following = views[end].get(key, {})
                if not pose or not following:
                    continue
                votes = rim_drivers(frames[i], frames[end], pose, following, pad_radius=.75, context=contact)
                if not votes:
                    votes = rim_drivers(frames[i], frames[end], pose, following, pad_radius=.75,
                                        sample_interiors=True, context=contact)
                for label, direction in votes.items():
                    first = max(0, min(i-2, anchor-2))
                    track = anatomical_track(views, grays, key, label, first, end, size)
                    if track is None and key != 'original':
                        identities = [physical_digit(v.get(key, {}), label, v.get('original', {}), size)
                                      for v in (views[i], views[end])]
                        if identities[0] and identities[0] == identities[1]:
                            track = anatomical_track(views, grays, 'original', identities[0], first, end, size)
                    if track is None:
                        continue
                    digit, pad_before, pad_after = track
                    delta = relative_pad_motion(context, first, end, pad_before, pad_after)
                    if delta is None:
                        continue
                    if delta@direction <= 0:
                        continue
                    witnesses.setdefault(digit, []).append((i, key, direction, float(delta@direction)))
    return witnesses


def review_pad_follow(obs, result):
    onset = result.get('onset')
    if not onset:
        return result
    bilateral = result.get('bilateralReview', {})
    # Revisit named calls only when the appearance vote has no supporting hand evidence.
    if result['driver'] and (bilateral.get('initial') != result['driver'] or
                             not bilateral.get('hand') or max(bilateral['hand']) > 0):
        return result
    paths = obs.get('rgb_paths', [])
    anchor = int(np.searchsorted(obs['numbers'], onset[0]))
    lo = max(0, anchor-6)
    paths = paths[lo:anchor+11]
    anchor -= lo
    if anchor < 2 or len(paths) < anchor+3:
        return result
    frames = [load_rgb(f) for f in paths]
    travel = [upper_travel(a,b) for a,b in zip(frames, frames[1:])]
    if sum(t is not None and t >= .03 for t in travel) < 2:
        return result
    full = native_proposals(paths)
    if not any(full.get(f.stem, {}).get('original') for f in paths):
        return result
    crops = native_proposals(paths, split=True)
    views = [{**full.get(f.stem, {}), **crops.get(f.stem, {})} for f in paths]
    votes = pad_witnesses(frames, views, travel, anchor)
    driver = supported_contact(votes)
    if driver is None or driver == result['driver']:
        return result
    evidence = sorted({int(paths[i].stem) for i, *_ in votes[driver]})
    return dict(result, driver=driver, padFollowReview=dict(previousDriver=result['driver'],
                contactFrames=evidence))


def supported_contact(votes):
    qualified = []
    for digit, rows in votes.items():
        times = {i for i, *_ in rows}
        views = {key for _, key, _, _ in rows}
        # Same-pixel crops are corroboration of identity, not separate contacts.
        if len(times) < 2 or (len(views) < 2 and len(times) < 3):
            continue
        if max(travel for _, _, _, travel in rows) < .16:
            continue
        qualified.append(digit)
    if len(qualified) == 1 and all(len({r[0] for r in rows}) < 2
                                   for d, rows in votes.items() if d != qualified[0]):
        return qualified[0]
    return None
