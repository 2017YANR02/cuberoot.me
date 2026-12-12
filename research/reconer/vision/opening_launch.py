"""First-turn recovery from registered finger motion and sustained layer rotation."""
import cv2
import numpy as np

from opening_pair_review import PHASES
from opening_surface_flow import layer_velocity_map
from opening_templates import pad_comotion
from sticker_onset import starts_moving


def layer_moves_one_interval_later(obs, start):
    """Separate a loaded but stationary layer from its first observed displacement."""
    motion = obs['motion'][start:start + 3]
    if len(motion) != 3:
        return False
    # observe() records the 90th percentile body-relative upper sticker travel
    # in sticker pitches, and the number of matched upper centers, in columns 3–4.
    travel, centers = motion[:, 3], motion[:, 4]
    speeds = obs['launch_speeds'][start:start + 3]
    spins = obs['sticker_spins'][start:start + 3]
    if len(speeds) != 3 or len(spins) != 3 or np.any(centers < 1):
        return False
    # A missing measurement must not turn an occluded or slow start into rest.
    if speeds[0] is None or not 0 <= speeds[0] <= .02 or travel[0] > .02 or spins[0]:
        return False
    if not np.all(travel[1:] >= .045):
        return False
    # When the angular fit drops out at release, require independently tracked
    # local displacement at that interval and angular confirmation at the next.
    return bool(spins[1] or (speeds[1] is not None and speeds[1] >= .026 and spins[2]))


def contact_launch_candidate(obs, initial):
    """Find a distinct corner onset with measured rest and two initial rotations."""
    candidate = obs.get('corner_start')
    if candidate is None or candidate == initial:
        return None
    start = int(np.searchsorted(obs['numbers'], candidate[0]))
    spins = obs['sticker_spins']
    if start < 1 or start + 1 >= len(spins):
        return None
    rest = obs['launch_speeds'][start - 1]
    if rest is None or not 0 <= rest <= .035 or spins[start - 1]:
        return None
    if not spins[start] or spins[start] != spins[start + 1]:
        return None
    if initial is not None:
        # Keep a boundary independently confirmed by sticker centers. A later
        # burst also cannot replace an earlier observed layer rotation.
        original = int(np.searchsorted(obs['numbers'], initial[0]))
        if initial == obs.get('measured') or any(spins[original:start]):
            return None
    return start


def confirmed_corner_launch(obs, start):
    """Corroborate the corner onset with a separate body-relative speed estimate."""
    speeds = obs['launch_speeds']
    spins = obs['sticker_spins'][start:start + 4]
    if start < 1 or len(spins) < 3 or start + len(spins) > len(speeds):
        return False
    direction = spins[0]
    if not direction or any(spin == -direction for spin in spins):
        return False
    # Allow one lost corner interval as a finger covers the moving sticker.
    # A changing hand silhouette or a single rigid camera jolt is insufficient.
    matched = [i for i, spin in enumerate(spins) if spin == direction]
    return len(matched) >= 3 and any(
        starts_moving(speeds[start - 1], speeds[start], speeds[start + i])
        for i in matched[1:]
    )


def continuing_neighbors(first, second):
    """Two nearby sticker centers must survive the boundary and continue their travel."""
    xy, velocity, shift, pitch = first
    later, next_velocity, _, _ = second
    if min(len(xy), len(later)) < 2:
        return False
    # Both tracks use the measured center of the shared middle exposure.
    distances = np.linalg.norm((xy + velocity + shift)[:, None] - later, axis=2)
    following = next_velocity[distances.argmin(axis=1)]
    speed = np.linalg.norm(velocity, axis=1)
    next_speed = np.linalg.norm(following, axis=1)
    kept = ((distances.min(axis=1) < .001 * pitch) & (speed >= .026 * pitch)
            & (next_speed >= .026 * pitch)
            & ((velocity * following).sum(axis=1) > .65 * speed * next_speed))
    gap = np.linalg.norm(xy[:, None] - xy, axis=2)
    aligned = velocity @ velocity.T > .65 * speed[:, None] * speed
    return bool(np.any(kept[:, None] & kept & aligned & (gap > .25 * pitch) & (gap < 2.5 * pitch)))


def pad_tracks_layer(obs, start, digit, bank):
    """Check skin/sticker co-motion on this exposure pair only."""
    frame = obs['registration'][start]
    refs = bank['images'][:, digit, 1]
    distances = np.abs(refs.astype(np.int16) - frame).mean(axis=(1, 2))
    selected = np.argsort(distances)[:5]
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST)
    dis.setFinestScale(0)
    sites = bank['contact_sites'][selected, digit, 0, 0].copy()
    for group, points in zip(selected, sites):
        valid = (points >= 0).all(axis=1)
        x, y = points[valid].astype(int).T
        points[valid] += dis.calc(refs[group], frame, None)[y, x]
    for key in ('corner_layer', 'neighbor_layer', 'local_layer'):
        layer = obs[key][start]
        if not len(layer[0]):
            continue
        pair = dict(registration=obs['registration'][start:start + 2],
                    skin_maps=obs['skin_maps'][start:start + 2], local_layer=[layer],
                    layer_maps=[layer_velocity_map(layer)])
        support = pad_comotion(pair, 0, sites.reshape(-1, 2)).reshape(len(selected), -1)
        if len(np.unique(bank['cameras'][selected][support.any(axis=1)])) >= 2:
            return True
    return False


def first_loaded_interval(obs, start, digit, bank):
    """Refine a detected turn back to a witnessed transition from rest to motion."""
    speeds, spins = obs['launch_speeds'], obs['sticker_spins']
    for i in range(max(1, start - round(.16 * obs['fps'])), start):
        rest = speeds[i - 1]
        if rest is None or not 0 <= rest <= .02 or obs['motion'][i - 1, 3] > .02:
            continue
        directions = {s for s in spins[i:start + 1] if s}
        if len(directions) != 1:
            continue
        # Every intervening interval must belong to the same moving episode.
        if any(not spins[k] and (speeds[k] is None or speeds[k] < .026)
               for k in range(i, start + 1)):
            continue
        tracked = obs['local_layer'][i:i + 2]
        corners = obs.get('corner_start')
        corner_onset = corners is not None and corners[0] == obs['numbers'][i]
        neighbors = continuing_neighbors(*tracked)
        if not corner_onset and not neighbors:
            continue
        if pad_tracks_layer(obs, i, digit, bank):
            return i, 'pad-and-layer'
        # A weak initial sticker displacement may precede visible pad co-motion.
        # Require distal skin to leave rest at that boundary, with the same pair
        # of stickers already moving through to the confirmed contact interval.
        hand = obs['hands'][i - 1:i + 1, digit]
        if (neighbors and spins[i + 1] and np.all(hand[:, 4] > 0)
                and hand[0, 5] <= .02 and hand[1, 5] >= .026
                and pad_tracks_layer(obs, i + 1, digit, bank)):
            return i, 'continuous-stickers-and-distal-motion'
    return None


def earlier_rotation(obs, start):
    """Walk back only within one short episode with measured motion in every gap."""
    speeds = obs['launch_speeds']
    limit = round(.16 * obs['fps'])
    for i in range(max(1, start-limit), start-1):
        rest = speeds[i-1]
        if rest is None or rest > .035:
            continue
        if any(s is None or s < .045 for s in speeds[i+2:start+1]):
            continue
        rotations = [layer_velocity_map(row) for row in obs['corner_layer'][i:i+2]]
        if any(r is None for r in rotations):
            continue
        spins = [fit[1,0]-fit[0,1] for fit,_ in rotations]
        if spins[0]*spins[1] <= 0:
            continue
        later = (layer_velocity_map(row) for row in obs['corner_layer'][i+2:start+1])
        if all(r is None or (r[0][1,0]-r[0][0,1])*spins[0] > 0 for r in later):
            return i
    return None


def trajectory_scores(frames, start, bank):
    """Match changes on visible finger tissue with a shared warp for all four roles."""
    idx = start + PHASES[1:4]
    if idx[-1] >= len(frames):
        return np.zeros(4)
    query = np.asarray([frames[i] for i in idx])
    refs = bank['images'][:, :, 1:4]
    appearance = np.abs(refs[:,:,0].astype(np.int16)-query[0]).mean(axis=(2,3)).min(axis=1)
    closest = np.argsort(appearance)[:5]
    yy, xx = np.indices(query.shape[1:], dtype=np.float32)
    grid = np.dstack([xx, yy])
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST)
    dis.setFinestScale(0)
    votes = []
    for g in closest:
        poses = refs[g].astype(np.float32)
        placement = np.mean(poses[:,0], axis=0).astype(np.uint8)
        warp = grid + dis.calc(placement, query[0], None)
        aligned = np.float32([cv2.remap(im, warp, None, cv2.INTER_LINEAR,
                                        borderMode=cv2.BORDER_REPLICATE) for im in query])
        # All hypotheses see exactly the same region and the same RGB motion.
        # Distal reference masks contain only tissue visible in the training view.
        region = bank['distal_masks'][g,:,1:4].max(axis=0).astype(np.float32)/255.
        interval_votes = []
        for t in (0,1):
            movement = poses[:,t+1]-poses[:,t]
            observed = aligned[t+1]-aligned[t]
            weight = np.maximum(region[t],region[t+1])*np.minimum(np.ptp(movement,axis=0),64.)
            mass = max(weight.sum(),1.)
            power = (weight*observed**2).sum()/mass
            ref_power = (weight*movement**2).sum(axis=(1,2))/mass
            dot = (weight*movement*observed).sum(axis=(1,2))/mass
            # A matched stationary patch or a constant silhouette gives zero.
            similarity = 2*dot/(ref_power+power+16.)
            interval_votes.append(similarity)
        votes.append(interval_votes)
    votes = np.asarray(votes)
    # Compare the two windows independently. Require an advantage over every
    # other proposed digit in both windows, supported by two different cameras.
    scores = np.zeros(4)
    cameras = bank['cameras'][closest]
    for digit in range(4):
        matches = votes[:,:,digit]
        leads = matches - np.delete(votes,digit,axis=2).max(axis=2)
        strength = np.minimum(matches, leads).min(axis=1)
        independent = [strength[cameras==c].max() for c in np.unique(cameras)]
        if len(independent)>=2:
            scores[digit] = max(0.,sorted(independent)[-2])
    return scores
