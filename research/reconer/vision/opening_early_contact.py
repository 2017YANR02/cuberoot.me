"""Review an uncorroborated release peak for an earlier, gradual sticker departure."""
from functools import lru_cache

import cv2
import numpy as np

from joint_crops import load_rgb
from opening_first_slip import launch_driver, registered_digit
from opening_occluded_contact import tracked_joints
from opening_precontact import chain, native_proposals
from opening_sticker_proposal import color_plane, tracked_rim_driver


def possible_late_peak(result):
    hand = result.get('bilateralReview', {}).get('hand')
    return (bool(result.get('onset')) and hand is not None and len(hand) == 2 and not any(hand)
            and 'timingRefinement' not in result and 'stickerProposal' not in result
            and all(not k.endswith('Review') or k in ('bilateralReview', 'pairReview', 'previousReview')
                    for k in result))


def gradual_departure(first, peak, strength):
    """Find a persistent departure across reference frames before the release peak."""
    for i in range(max(6, first, peak-14), peak-3):
        def supported(j):
            refs = [strength(j, lag) for lag in (2, 3, 4, 5)]
            return max(refs[:2]) >= .030 and sum(v >= .025 for v in refs) >= 2

        if not supported(i) or supported(i-1):
            continue
        following = (i+1, i+2)
        # A long reference can repeatedly span the same brief preparatory twitch.
        if (all(max(strength(t, lag) for lag in (2, 3, 4, 5)) >= .030 for t in following)
                and max(strength(t, lag) for t in following for lag in (2, 3)) >= .020):
            return i
    return None


def stable_hand(frames, views, finger):
    """Reconcile chirality only on a single continuously visible physical hand."""
    size = np.array(frames[0].shape[1::-1])
    grays = [cv2.cvtColor(f, cv2.COLOR_RGB2GRAY) for f in frames]
    observations = []
    for i, view in enumerate(views):
        original = view.get('original', {})
        physical = [d for d in ('L'+finger, 'R'+finger) if np.isfinite(chain(original, d, size)).all()]
        if len(physical) != 1:
            return None
        d = physical[0]
        reflected = registered_digit(original, d, view.get('reflected', {}), size)
        if not reflected:
            return None
        joints = chain(original, d, size)[:3]
        if observations:
            old = observations[-1][2]
            tol = max(2., .55*np.linalg.norm(old[1]-old[0]))
            if tracked_joints(grays[i-1], grays[i], old[None], joints[None], tol).sum() < 2:
                return None
        observations.append((d, reflected, joints))
    sides = {r[0] for _, r, _ in observations}
    if len(sides) == 1 and sum(d == r for d, r, _ in observations) >= 2:
        return sides.pop()
    return None


def review_early_contact(obs, result):
    prefix = obs.get('prefix_paths', [])
    if not prefix or not possible_late_peak(result) or obs.get('corner_start') is not None:
        return result
    onset = result['onset']
    paths = [*prefix, *obs['rgb_paths']]
    peak = len(prefix) + int(np.searchsorted(obs['numbers'], onset[0]))
    if peak < len(prefix)+4 or peak >= len(paths)-1:
        return result
    lo = max(0, peak-20)
    paths = paths[lo:peak+2]
    if any(int(b.stem)-int(a.stem) != 1 for a, b in zip(paths, paths[1:])):
        return result
    frames = [load_rgb(path) for path in paths]
    peak -= lo

    @lru_cache(None)
    def strength(i, lag, orientation=0):
        a, b = frames[i-lag], frames[i+1]
        if orientation:
            a, b = np.rot90(a, orientation), np.rot90(b, orientation)
        plane = color_plane(a, b)
        return plane[0] if plane is not None else 0.

    start = gradual_departure(len(prefix)-lo, peak, strength)
    if start is None:
        return result
    # Confirm growing separation on one continuous face from departure to the
    # reported peak. A side-facing turn can put the held body left or right.
    def continues(orientation):
        def travel(i):
            return max(strength(i, lag, orientation) for lag in (2, 3, 4, 5))
        curve = [travel(i) for i in range(start, peak+1)]
        return (min(curve[:3]) >= .025 and max(curve[2:]) >= .085
                and all(max(curve[t:t+3]) >= .032 for t in range(len(curve)-2)))

    if not any(continues(k) for k in (0, 1, 3)):
        return result
    begin = max(0, start-5)
    end = min(len(paths), start+9)
    full = native_proposals(paths[begin:end])

    def contact(j):
        a, b = j-3, min(j+7, len(paths))
        if a < 0 or b-j < 6 or not full:
            return None
        return (launch_driver(frames[a:b], paths[a:b], 3, full=full)
                or tracked_rim_driver(frames[a:b], paths[a:b], 3, full))

    driver = contact(start)
    side = None
    # An adjacent contact can span a brief occlusion, provided that the same
    # physical digit is traceable throughout both the contact and the departure.
    for j in ((start,) if driver else (start-2, start+2)):
        candidate = driver if j == start else contact(j)
        if not candidate:
            continue
        a, b = min(start, j)-3, min(len(paths), max(start, j)+6)
        side = stable_hand(frames[a:b], [full.get(f.stem, {}) for f in paths[a:b]], candidate[1])
        if side:
            driver = side+candidate[1]
            break
    if result['driver'] and result['driver'] != driver and not side:
        return result
    if driver is None:
        if result.get('driver') or obs.get('measured') is not None or not any(continues(k) for k in (1, 3)):
            return result
    return dict(result, onset=[int(f.stem) for f in paths[start:start+2]], driver=driver,
                earlyContactReview=dict(previousOnset=onset, previousDriver=result['driver']))
