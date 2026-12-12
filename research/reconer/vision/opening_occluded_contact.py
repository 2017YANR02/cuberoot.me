"""Identify an occluded turning finger using visible joints and body-relative sticker motion."""
import cv2
import numpy as np

from joint_crops import load_rgb
from opening_precontact import chain, distinguishable_fingers, native_proposals, rim_drivers, upper_travel


def tracked_joints(first, last, seeds, targets, tolerance):
    points = seeds.astype(np.float32).reshape(-1,1,2)
    lk = dict(winSize=(9,9),maxLevel=2)
    forward,valid,_ = cv2.calcOpticalFlowPyrLK(first,last,points,None,**lk)
    back,seen,_ = cv2.calcOpticalFlowPyrLK(last,first,forward,None,**lk)
    return ((valid&seen).reshape(seeds.shape[:-1]).astype(bool)
            & (np.linalg.norm((back-points).reshape(seeds.shape),axis=2)<.9)
            & (np.linalg.norm(forward.reshape(seeds.shape)-targets,axis=2)<tolerance))


def separated_release(views, grays, active, other, digit, size):
    """Follow one anatomical chain in two orientations until its neighbor is visible."""
    rival = digit[0] + ('3' if digit[1]=='2' else '2')
    support = ('L' if digit[0]=='R' else 'R') + digit[1]
    previous = None
    for i,view in enumerate(views):
        crops = [view.get(active+orientation,{}) for orientation in ('Upright','Inverted')]
        joints = np.array([chain(crop,digit,size)[1:] for crop in crops])
        if not np.isfinite(joints).all():
            return None
        scale = np.median(np.linalg.norm(np.diff(joints,axis=1),axis=2))
        if scale<2 or np.linalg.norm(joints[0]-joints[1],axis=1).max()>.65*scale:
            return None
        if previous is not None:
            if np.linalg.norm(joints-previous,axis=2).max()>.5*scale:
                return None
            tolerance = .3*scale
            forward = tracked_joints(grays[i-1],grays[i],previous,joints,tolerance)
            reverse = tracked_joints(grays[i],grays[i-1],joints,previous,tolerance)
            if np.min(np.sum(forward & reverse,axis=1))<2:
                return None
        previous = joints
        if i<=2:
            # Both crops can see the same hand; require a spatially distinct support chain.
            supports = [chain(view.get(other+o,{}),support,size)[1:] for o in ('Upright','Inverted')]
            if not any(np.isfinite(hand).all() and np.linalg.norm(hand[0]-joints[0,0])>2*scale
                       for hand in supports):
                return None
        elif all(distinguishable_fingers(crop,digit,rival,size) for crop in crops):
            neighbor = np.array([chain(crop,rival,size)[1:] for crop in crops])
            if np.linalg.norm(neighbor[0]-neighbor[1],axis=1).max()<=.65*scale:
                return i
    return None


def contact_votes(frames, views):
    # Keep all locally moving pads, including competitors whose neighbors are
    # hidden. Only the subsequent trajectory can turn these votes into a name.
    votes = {}
    for side in ('left','right'):
        for orientation in ('Upright','Inverted'):
            key = side + orientation
            votes[key] = [rim_drivers(frames[i],frames[i+1],views[i].get(key,{}),
                                      views[i+1].get(key,{}),sample_interiors=True,
                                      pad_radius=.75,allow_unseparated=True) for i in range(3)]
    return votes


def agreed_driver(votes, side):
    ballots = votes[side+'Upright'] + votes[side+'Inverted']
    if len(ballots[0]) != 1 or any(v.keys()!=ballots[0].keys() for v in ballots):
        return None
    digit, = ballots[0]
    direction = ballots[0][digit]
    return digit if all(v[digit]@direction >= .7 for v in ballots[1:]) else None


def release_contact(frames, views, votes=None):
    if votes is None:
        votes = contact_votes(frames,views)
    size = np.array(frames[0].shape[:2][::-1])
    for side,other in [('left','right'),('right','left')]:
        if any(v for o in ('Upright','Inverted') for v in votes[other+o]):
            continue
        digit = agreed_driver(votes,side)
        if digit is None:
            continue
        grays = [cv2.cvtColor(frame,cv2.COLOR_RGB2GRAY) for frame in frames]
        release = separated_release(views,grays,side,other,digit,size)
        if release is not None:
            return digit,release
    return None


def accelerating_layer(trace, start):
    """Require two growing rotations relative to a comparatively quiet cube body."""
    if trace is None or start < 1 or start+1 >= len(trace):
        return False
    rows = trace[start-1:start+2]
    if any(row is None or not np.isfinite(row[:3]).all() for row in rows):
        return False
    pre, onset, following = (row[0]-row[1] for row in rows)
    return (abs(onset) >= max(.65,1.5*abs(pre)) and onset*following > 0
            and abs(following) >= 1.25*abs(onset)
            and all(abs(row[1]) < .35*abs(row[0]-row[1]) for row in rows[1:])
            and rows[1][2] >= .025 and rows[2][2] > rows[1][2])


def proximal_contact(frames, views, votes):
    """Track the rival's PIP separately while both views follow the driving pad."""
    size = np.array(frames[0].shape[:2][::-1])
    orientations = ('Upright','Inverted')
    grays = [cv2.cvtColor(frame,cv2.COLOR_RGB2GRAY) for frame in frames[:4]]
    for side,other in [('left','right'),('right','left')]:
        digit = agreed_driver(votes,side)
        if digit is None:
            continue
        opposition = [votes[other+o] for o in orientations]
        if any(v for crop in opposition for v in crop[1:]) or sum(len(crop[0]) for crop in opposition)>1:
            continue
        if distinct_proximal_track(views,grays,side,other,digit,size,opposition):
            return digit
    return None


def distinct_proximal_track(views, grays, side, other, digit, size, opposition):
    orientations = ('Upright','Inverted')
    rival = digit[0] + ('3' if digit[1]=='2' else '2')
    support = ('L' if digit[0]=='R' else 'R') + digit[1]
    previous = previous_pip = None
    for i,view in enumerate(views[:4]):
        crops = [view.get(side+o,{}) for o in orientations]
        active = np.array([chain(crop,digit,size)[1:] for crop in crops])
        if not np.isfinite(active).all():
            return False
        scale = np.median(np.linalg.norm(np.diff(active,axis=1),axis=2))
        if scale<2 or np.linalg.norm(active[0]-active[1],axis=1).max()>.65*scale:
            return False
        if i:
            matched = tracked_joints(grays[i-1],grays[i],previous,active,.3*scale)
            matched &= tracked_joints(grays[i],grays[i-1],active,previous,.3*scale)
            if matched.sum(axis=1).min()<2 or np.linalg.norm(active-previous,axis=2).max()>.5*scale:
                return False
        previous = active
        if i==3:
            return True
        supports = [chain(view.get(other+o,{}),support,size)[1:] for o in orientations]
        distinct = [s for s in supports if np.isfinite(s).all() and
                    np.linalg.norm(s[0]-active[0,0])>2*scale]
        if not distinct:
            return False
        if i==0 and any(crop[0] for crop in opposition):
            k = next(k for k,crop in enumerate(opposition) if crop[0])
            candidate, = opposition[k][0]
            tip = chain(view.get(other+orientations[k],{}),candidate,size)[-1]
            if not any(np.linalg.norm(tip-s[-1])<scale for s in distinct):
                return False
        pip = np.array([chain(crop,rival,size)[1:2] for crop in crops])
        if not np.isfinite(pip).all() or np.linalg.norm(pip[0]-pip[1])>.75*scale:
            return False
        offsets = active[:,0]-pip[:,0]
        lengths = np.linalg.norm(offsets,axis=1)
        if lengths.min()<.7*scale or offsets[0]@offsets[1]<.85*np.prod(lengths):
            return False
        if i and not (tracked_joints(grays[i-1],grays[i],previous_pip,pip,.3*scale)
                      & tracked_joints(grays[i],grays[i-1],pip,previous_pip,.3*scale)).all():
            return False
        previous_pip = pip
    return False


def tracked_finger_pair(frames, poses, digit, size):
    """Keep both PIP–DIP–tip chains distinct during preparation and first contact."""
    rival = digit[0]+('3' if digit[1]=='2' else '2')
    if not all(distinguishable_fingers(view,digit,rival,size) for view in poses):
        return False
    joints = [np.array([chain(view,d,size)[1:] for d in (digit,rival)]) for view in poses]
    grays = [cv2.cvtColor(frame,cv2.COLOR_RGB2GRAY) for frame in frames]
    for i,(before,after) in enumerate(zip(joints,joints[1:])):
        scale = np.median(np.linalg.norm(np.diff(before,axis=1),axis=2))
        forward = tracked_joints(grays[i],grays[i+1],before,after,.35*scale)
        reverse = tracked_joints(grays[i+1],grays[i],after,before,.35*scale)
        if (forward & reverse).sum(axis=1).min()<2:
            return False
    return True


def corroborated_pad(paths, frames, crop_views, crop_votes):
    """Resolve crop chirality using the same tracked pad on the full image and its reflection."""
    at = 2  # two preparation exposures before the onset-to-next exposure pair
    local = [(key,digit,direction) for key,ballots in crop_votes.items()
             for digit,direction in ballots[1].items()]
    if len({crop for crop,_,_ in local})<2 or len({digit[1] for _,digit,_ in local})!=1:
        return None
    full = native_proposals(paths)
    if not full:
        return None
    size = np.array(frames[0].shape[1::-1])
    candidates = []
    for key in ('original','reflected'):
        poses = [full.get(path.stem,{}).get(key,{}) for path in paths]
        votes = rim_drivers(frames[at],frames[at+1],poses[at],poses[at+1],
                            sample_interiors=True,pad_radius=.75)
        if len(votes)!=1:
            return None
        digit,direction = next(iter(votes.items()))
        if not tracked_finger_pair(frames,poses,digit,size):
            return None
        candidates.append(digit)
        for j in (at,at+1):
            joints = chain(poses[j],digit,size)[1:]
            scale = np.median(np.linalg.norm(np.diff(joints,axis=0),axis=1))
            for crop,label,movement in local:
                proposal = chain(crop_views[j-at].get(crop,{}),label,size)[1:]
                if (label[1]!=digit[1] or movement@direction<.8 or not np.isfinite(proposal).all()
                        or np.linalg.norm(proposal-joints,axis=1).max()>.65*scale):
                    return None
    if candidates[0]==candidates[1] and any(label==candidates[0] for _,label,_ in local):
        return candidates[0]
    return None


def review_occluded_contact(obs, result):
    if result['driver'] is not None or result['onset'] is None:
        return result
    paths = obs.get('rgb_paths')
    if not paths:
        return result
    start = int(np.searchsorted(obs['numbers'],result['onset'][0]))
    if start<1 or start+3>=len(paths):
        return result
    sample = paths[start-1:start+9]
    frames = [load_rgb(path) for path in sample[:4]]
    # Timing comes from the opening detector; require a directly observed
    # increase in body-relative sticker travel before checking finger identity.
    pre,onset,following = [upper_travel(a,b) for a,b in zip(frames,frames[1:])]
    release_motion = (all(x is not None and np.isfinite(x) for x in (pre,onset,following))
                      and onset>=max(.03,1.4*pre) and following>=1.2*onset)
    proximal_motion = accelerating_layer(obs.get('body_trace'),start)
    if not (release_motion or proximal_motion):
        return result
    if not release_motion:
        sample = sample[:4]
    poses = native_proposals(sample,split=True)
    if not poses:
        return result
    frames.extend(load_rgb(path) for path in sample[4:])
    views = [poses.get(path.stem,{}) for path in sample]
    votes = contact_votes(frames,views)
    contact = release_contact(frames,views,votes) if release_motion else None
    contact_frames = [int(path.stem) for path in sample[:4]]
    if contact is not None:
        digit,release = contact
        return dict(result,driver=digit,releaseContactReview=dict(
                    contactFrames=contact_frames,separatedFrame=int(sample[release].stem)))
    digit = proximal_contact(frames,views,votes) if proximal_motion else None
    if digit is not None:
        return dict(result,driver=digit,proximalContactReview=dict(
                    contactFrames=contact_frames,rivalProximalFrames=contact_frames[:3]))
    if release_motion and start>=2:
        paths_to_contact = paths[start-2:start+2]
        digit = corroborated_pad(paths_to_contact,[load_rgb(paths_to_contact[0]),*frames[:3]],
                                 views[1:3],votes)
        if digit is not None:
            return dict(result,driver=digit,trackedPadReview=dict(
                        evidenceFrames=[int(path.stem) for path in paths_to_contact]))
    return result

def cross_hand_contact(paths, frames, previous):
    """Connect an early crop contact to a later full-image contact on the same chain."""
    size = np.array(frames[0].shape[1::-1])
    full = native_proposals(paths)
    views = [full.get(path.stem,{}).get('original',{}) for path in paths]
    if not full:
        return None
    grays = [cv2.cvtColor(frame,cv2.COLOR_RGB2GRAY) for frame in frames]
    # Locate an independent release witness before requesting crop estimates.
    for end in range(4,len(frames)-1):
        late = rim_drivers(frames[end],frames[end+1],views[end],views[end+1],
                           pad_radius=.75)
        if len(late)!=1:
            continue
        digit,direction = next(iter(late.items()))
        other = ('R' if digit[0]=='L' else 'L')+digit[1]
        if previous is not None and previous!=other:
            continue
        rival = digit[0]+('3' if digit[1]=='2' else '2')
        if not all(distinguishable_fingers(v,digit,rival,size) for v in views[:3]):
            continue
        active = np.array([chain(v,digit,size)[1:] for v in views[:end+1]])
        support = np.array([chain(v,other,size)[1:] for v in views[:3]])
        if not np.isfinite(active).all() or not np.isfinite(support).all():
            continue
        scale = np.median(np.linalg.norm(np.diff(active,axis=1),axis=2))
        if scale<=1 or np.min(np.linalg.norm(support[:,-1]-active[:3,-1],axis=1))<2*scale:
            continue
        consistent = True
        for i,(a,b) in enumerate(zip(active,active[1:])):
            forward = tracked_joints(grays[i],grays[i+1],a[None],b[None],.4*scale)
            reverse = tracked_joints(grays[i+1],grays[i],b[None],a[None],.4*scale)
            if (forward & reverse).sum()<2:
                consistent = False
                break
        if not consistent:
            continue
        # A visible supporting index may shift with the grip. Require the
        # candidate, not that support, to depart with the turning sticker.
        support_end = chain(views[end],other,size)[-1]
        departure = active[end,-1]-active[1,-1]
        if (not np.isfinite(support_end).all() or np.linalg.norm(departure)<.5*scale or
                np.linalg.norm(support_end-support[1,-1])>.5*np.linalg.norm(departure)):
            continue
        crops = native_proposals(paths[:4],split=True)
        for i in (1,2):
            early = []
            for key,view in crops.get(paths[i].stem,{}).items():
                following = crops.get(paths[i+1].stem,{}).get(key,{})
                votes = rim_drivers(frames[i],frames[i+1],view,following,pad_radius=.75)
                for label,vector in votes.items():
                    joints = chain(view,label,size)[1:]
                    early.append(label==digit and vector@direction>=.6 and
                                 np.linalg.norm(joints-active[i],axis=1).max()<=scale and
                                 vector@departure>=.6*np.linalg.norm(departure))
            if early and all(early):
                return digit,i,end
    return None
