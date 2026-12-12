"""Review an unresolved slow release using its pre-contact hand and sticker tracks."""
import json
import shutil
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

from joint_crops import load_rgb
from opening_sticker_body import sticker_body_motion, sticker_tracks, surface_fit

DIGITS = ('L2', 'L3', 'R2', 'R3')


def slow_release(trace, anchor):
    """Trace a confirmed layer rotation back to a sustained departure from local rest."""
    if not trace or anchor < 3:
        return None
    stop = min(len(trace), anchor+4)
    for peak in range(max(3,anchor-1),stop):
        row = trace[peak]
        if row is None or abs(row[0]-row[1]) < .85 or row[2] < .035:
            continue
        direction = np.sign(row[0]-row[1])
        for i in range(max(3,peak-10),peak+1):
            window = trace[max(0,i-4):peak+1]
            if any(v is None for v in window):
                continue
            motions = np.asarray(window)
            angles = direction*(motions[:,0]-motions[:,1])
            npre = min(4,i)
            drift = np.median(angles[:npre])
            departure = angles[npre:]-drift
            noise = np.median(motions[:npre,2])
            if np.max(motions[:npre,2]) > .025 or np.max(abs(angles[:npre])) > .45:
                continue
            if len(departure)<2 or min(departure[:3]) < -.06 or max(departure[:3]) < .12:
                continue
            # Allow either a small angular departure or an increase in relative
            # travel during finger loading before the rotation becomes measurable.
            if (angles[npre] >= .12 and departure[0] >= .12) or (motions[npre,2] >= max(.012,1.8*noise) and departure[0] >= 0):
                return i,peak
    return None


def native_proposals(paths, *, split=False):
    if sys.platform != 'darwin' or not shutil.which('swift'):
        return {}
    helper = Path(__file__).with_name('observe_wide_hands.swift')
    try:
        args = ['swift',str(helper)] + (['--split'] if split else [])
        proc = subprocess.run([*args,*map(str,paths)],capture_output=True,
                              check=True,timeout=30)
        return json.loads(proc.stdout)
    except (OSError, subprocess.SubprocessError, ValueError):
        return {}


def chain(view, digit, size):
    coords = view.get(digit, [None]*4)
    return np.array([xy if xy is not None else [np.nan,np.nan] for xy in coords])*size


def contact_interval(rgb, following, poses, next_poses):
    """Measure visible pad flow and neighboring upper stickers in the same body frame."""
    result = {}
    tracks = sticker_tracks(rgb, following)
    if tracks is None:
        return result
    src,dst,pitch = tracks
    lower = src[:,1] >= np.percentile(src[:,1],68)
    upper = src[:,1] <= np.percentile(src[:,1],55)
    body = surface_fit(src[lower],dst[lower],pitch)
    if body is None:
        return result
    layer = surface_fit(src[upper],dst[upper],pitch)
    relative = (dst-src@body[:,:2].T-body[:,2])/pitch
    body_error = np.linalg.norm(relative,axis=1)
    hue,sat,val = cv2.split(cv2.cvtColor(rgb,cv2.COLOR_RGB2HSV))
    skin = ((hue<23)|(hue>164)) & (sat>=24) & (sat<164) & (val>42)
    colored = ((sat>75)&(hue>=24)) | (sat>160) | ((sat<35)&(val>130))
    sticker = cv2.boxFilter(colored.astype(np.float32),-1,(5,5))
    x,y = src.round().astype(int).T
    visible = (sticker[y,x]>.4) & (src[:,1] < np.percentile(src[:,1],73))
    gray = cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY)
    nxt = cv2.cvtColor(following,cv2.COLOR_RGB2GRAY)
    size = np.array(gray.shape[::-1])
    yy,xx = np.ogrid[:gray.shape[0],:gray.shape[1]]
    for digit in DIGITS:
        joints = chain(poses.get('original',{}),digit,size)
        after = chain(next_poses.get('original',{}),digit,size)
        if not np.isfinite(joints[1:]).all() or not np.isfinite(after[1:3]).all():
            continue
        mirrored = chain(poses.get('reflected',{}),digit,size)
        if np.isfinite(mirrored[2:]).all() and np.max(np.linalg.norm(mirrored[2:]-joints[2:],axis=1))>.55*pitch:
            continue
        rival = digit[0]+('3' if digit[1]=='2' else '2')
        other = chain(poses.get('original',{}),rival,size)
        if np.isfinite(other[1]).all() and np.linalg.norm(joints[1]-other[1])<.28*pitch:
            continue
        pad = .8*joints[3] + .2*joints[2]
        region = (xx-pad[0])**2 + (yy-pad[1])**2 < (.48*pitch)**2
        if not region.any() or skin[region].mean()<.33:
            continue
        distance = np.linalg.norm(src-pad,axis=1)/pitch
        near = visible & (distance < 1.8)
        if near.sum()<2 or distance[near].min()>.65:
            continue
        active = near.copy()
        if layer is not None:
            layer_error = np.linalg.norm(dst-(src@layer[:,:2].T+layer[:,2]),axis=1)/pitch
            active &= (layer_error<body_error)&(body_error>.008)
        # A quiet contact only anchors identity. Motion votes require neighbors
        # that the upper-layer fit explains better than the body.
        moving = layer is not None and active.sum()>=2
        neighbors = active if moving else near
        vec = np.median(relative[neighbors],axis=0)
        pts = cv2.goodFeaturesToTrack(gray,24,.001,2,mask=np.uint8(region&skin))
        if pts is None or len(pts)<2:
            continue
        # Track joint proposals and actual visible skin separately. A landmark
        # jump or a slide onto a sticker edge cannot carry finger identity.
        anchors = np.concatenate([joints[1:].astype(np.float32)[:,None],pts])
        lk = dict(winSize=(7,7),maxLevel=2)
        forward,seen,_ = cv2.calcOpticalFlowPyrLK(gray,nxt,anchors,None,**lk)
        back,returned,_ = cv2.calcOpticalFlowPyrLK(nxt,gray,forward,None,**lk)
        valid = (seen&returned).ravel().astype(bool)&(np.linalg.norm(back-anchors,axis=2).ravel()<.55)
        joint_error = np.linalg.norm(forward[:3,0]-after[1:],axis=1)
        if np.sum(valid[:3] & (joint_error<.42*pitch))<2 or valid[3:].sum()<2:
            continue
        points = pts[valid[3:],0]
        observed = forward[3:,0][valid[3:]]
        local = np.median((observed-points@body[:,:2].T-body[:,2])/pitch,axis=0)
        speed = np.linalg.norm(vec)
        travel = np.linalg.norm(local)
        agreement = float(local@vec)/max(speed*travel,1e-8)
        follows = (moving and speed>=.018 and travel>=.016 and agreement>=.72
                   and .38*speed<=travel<=2.6*speed)
        result[digit] = (bool(follows),float(distance[near].min()),float(speed),agreement)
    return result


def independently_moving_layer(paths, trace, start, peak):
    """Check the proposed boundary from one resting exposure, independent of hand visibility."""
    if start < 2 or peak <= start or start+2 >= len(paths):
        return False
    first = trace[start]
    direction = np.sign(trace[peak][0]-trace[peak][1])
    if direction*(first[0]-first[1]) < .35 or first[2] < .02:
        return False
    rest = load_rgb(paths[start-2])
    spans = [sticker_body_motion(rest, load_rgb(paths[end])) for end in range(start,start+3)]
    if any(row is None for row in spans):
        return False
    angles = [direction*(row[0]-row[1]) for row in spans]
    travel = [row[2] for row in spans]
    return (abs(angles[0]) < .3 and travel[0] < .02
            and angles[1]-angles[0] >= .5 and travel[1]-travel[0] >= .02
            and angles[2] >= .8*angles[1] and travel[2] >= .9*travel[1])


def common_motion_at_end(paths, trace, anchor):
    """For a clipped stroke, compare the same visible stickers before and across the boundary."""
    remaining = len(trace)-anchor
    if anchor < 2 or not 1 <= remaining <= 3:
        return False
    tail = trace[anchor:]
    if any(row is None or abs(row[0]-row[1]) >= .6 or row[2] >= .04 for row in tail):
        return False
    before, at, after = [load_rgb(paths[i]) for i in (anchor-2,anchor,len(paths)-1)]
    spans = [sticker_body_motion(before, at), sticker_body_motion(at, after),
             sticker_body_motion(before, after)]
    if any(row is None or abs(row[0]-row[1]) >= .6 for row in spans):
        return False
    lead, release, total = spans
    return (lead[3] > .06 and release[3] > .025 and total[3] > lead[3]
            and lead[2] < .5*lead[3] and total[2] < .5*total[3]
            and release[2] < .04)


def _review_slow_release(obs, result, files):
    if files is None or result['onset'] is None or result['driver'] is not None:
        return result
    numbers = obs['numbers']
    anchor = int(np.searchsorted(numbers,result['onset'][0]))
    trace = obs.get('body_trace')
    if not trace or len(trace)+1 != len(files):
        return result
    if common_motion_at_end(files, trace, anchor):
        return dict(result, onset=None, bodyReview=dict(
            previousOnset=result['onset'], evidence='common-motion-through-window-end'))
    interval = slow_release(trace,anchor)
    if interval is None:
        return result
    start,peak = interval
    # This review only refines an extant boundary towards earlier evidence.
    start = min(start,anchor)
    timing = result
    if start < anchor and independently_moving_layer(files,trace,start,peak):
        timing = dict(result,onset=numbers[start:start+2].tolist(),stickerTimingReview=dict(
            previousOnset=result['onset'],confirmedInterval=numbers[peak:peak+2].tolist()))
    a,b = max(0,start-4), min(len(numbers),peak+7)
    paths = files[a:b]
    poses = native_proposals(paths)
    if not poses:
        return timing
    frames = [load_rgb(path) for path in paths]
    evidence = [contact_interval(im,nxt,poses.get(x.stem,{}),poses.get(y.stem,{}))
                for im,nxt,x,y in zip(frames,frames[1:],paths,paths[1:])]
    candidates = []
    for digit in DIGITS:
        held = [a+i for i,e in enumerate(evidence) if digit in e and start-4<=a+i<=start]
        moving = [a+i for i,e in enumerate(evidence) if digit in e and e[digit][0] and a+i>=start]
        if len(held)<3 or len(moving)<3 or not any(v+1 in moving for v in moving):
            continue
        # Join the loaded finger to the moving skin. A long gap could allow
        # the adjacent finger to take its place behind the cube.
        bridge = [i for i in range(held[0],moving[2]+1) if digit in evidence[i-a]]
        if any(v+1 in held for v in held) and max(np.diff(bridge)) <= 2:
            candidates.append((digit,held,moving))
    if len(candidates)!=1:
        return timing
    digit,held,moving = candidates[0]
    loading_start = start
    # A loaded finger can stay in contact while the layer is still at rest.
    # Keep the reference fixed so that several small one-frame fits cannot
    # turn an isolated wobble into a persistent departure.
    if moving[0]-start >= 3:
        for rest in (start,start-1):
            reference = frames[rest-a]
            for end in range(loading_start+1,moving[0]+1):
                span = sticker_body_motion(reference,frames[end-a])
                if span is None:
                    break
                angle = abs(span[0]-span[1])
                if angle >= .65 and span[2] >= .025 and end-loading_start >= 3:
                    release = trace[end-1:end+2]
                    if (len(release)==3 and all(row is not None for row in release)
                            and release[0][2] < release[1][2] < release[2][2]
                            and all(digit in evidence[i-a] for i in (end-2,end-1))):
                        start = end-1
                    break
                if angle > .4 or span[2] > .02:
                    break
            if start!=loading_start:
                break
    return dict(result,driver=digit,onset=numbers[start:start+2].tolist(),precontactReview=dict(
        previousOnset=result['onset'],confirmedInterval=numbers[peak:peak+2].tolist(),
        loadingInterval=numbers[loading_start:loading_start+2].tolist(),
        precontactFrames=numbers[held].tolist(),movingPadFrames=numbers[moving].tolist()))


def rising_travel_start(trace, anchor, *, first=4):
    """Find slow layer travel already underway before the classifier's strong interval."""
    for start in range(max(4, first, anchor-10), anchor-1):
        history = trace[start-4:start]
        release = trace[start:start+3]
        if len(release) != 3 or any(row is None for row in history+release):
            continue
        noise = np.median([row[2] for row in history])
        travel = [row[2] for row in release]
        if noise > .014 or max(row[2] for row in history) > .022:
            continue
        if travel[0] < max(.01,1.65*noise) or min(travel[1:]) < .85*travel[0]:
            continue
        later = [row[2] for row in trace[start+2:min(anchor+1,start+7)] if row is not None]
        if later and max(later) >= max(.025,2.8*noise):
            return start
    return None


def regional_travel(first, last):
    tracks = sticker_tracks(first,last)
    if tracks is None:
        return None
    src,dst,pitch = tracks
    top,bottom = np.percentile(src[:,1],[50,68])
    body = surface_fit(src[src[:,1]>=bottom],dst[src[:,1]>=bottom],pitch)
    if body is None:
        return None
    upper = src[:,1]<=top
    x = src[upper,0]
    left,right = np.percentile(x,[35,65])
    if right-left < pitch:
        return None
    residual = (dst-src@body[:,:2].T-body[:,2])/pitch
    groups = (upper & (src[:,0]<=left), upper & (src[:,0]>=right))
    if min(np.sum(group) for group in groups) < 3:
        return None
    return np.stack([np.median(residual[group],axis=0) for group in groups])


def sustained_regional_travel(frames, start):
    """Two separated patches must move together relative to the body after a quiet lead-in."""
    spans = [regional_travel(frames[a],frames[b]) for a,b in
             [(start-2,start),(start,start+2),(start,start+3)]]
    if any(v is None for v in spans):
        return False
    quiet,early,late = spans
    if np.linalg.norm(quiet,axis=1).max() > .022:
        return False
    directions = []
    for vectors in (early,late):
        lengths = np.linalg.norm(vectors,axis=1)
        if min(lengths)<.035:
            return False
        unit = vectors/lengths[:,None]
        if unit[0]@unit[1]<.72:
            return False
        directions.append(unit)
    return bool(np.min(np.sum(directions[0]*directions[1],axis=1))>=.8)


def distinguishable_fingers(view, first, second, size):
    a,b = (chain(view,digit,size)[1:] for digit in (first,second))
    if not np.isfinite([a,b]).all():
        return False
    # Compare each PIP, DIP and tip with its counterpart, in local bone lengths.
    scale = np.median(np.linalg.norm(np.diff([a,b],axis=1),axis=2))
    return scale > 1 and np.min(np.linalg.norm(a-b,axis=1)) > .5*scale


def material_masks(image):
    hue,sat,val = cv2.cvtColor(image,cv2.COLOR_RGB2HSV).transpose(2,0,1)
    skin = ((hue<23)|(hue>164)) & (sat>=24) & (sat<164) & (val>42)
    color = (sat>80) & (((hue>=24)&(hue<165)) | (sat>164))
    return skin,color


def rim_contact_context(first, last, *, tracks=None):
    """Measure the body and material masks once for all competing pose proposals."""
    if tracks is None:
        tracks = sticker_tracks(first,last)
    if tracks is None:
        return None
    src,dst,pitch = tracks
    lower = src[:,1]>=np.percentile(src[:,1],68)
    body = surface_fit(src[lower],dst[lower],pitch)
    if body is None:
        return None
    skin,color = material_masks(first)
    end_masks = material_masks(last)
    kernel = np.ones((3,3),np.uint8)
    interiors = [cv2.erode(mask.astype(np.uint8),kernel) for mask in (skin,color)]
    gray,nxt = [cv2.cvtColor(im,cv2.COLOR_RGB2GRAY) for im in (first,last)]
    return body, pitch, skin, color, interiors, gray, nxt, end_masks


def rim_drivers(first, last, pose, following, *, sample_interiors=False, pad_radius=.4,
                allow_unseparated=False, context=None):
    """Compare visible finger skin and adjacent colored sticker tracks against the held body."""
    if context is None:
        context = rim_contact_context(first, last)
    if context is None:
        return {}
    body, pitch, skin, color, interiors, gray, nxt, end_masks = context
    h, w = gray.shape
    size = np.array([w,h])
    yy,xx = np.ogrid[:h,:w]
    lk = dict(winSize=(7,7),maxLevel=2)
    drivers = {}
    for digit in DIGITS:
        rival = digit[0]+('3' if digit[1]=='2' else '2')
        if not allow_unseparated and not distinguishable_fingers(pose,digit,rival,size):
            continue
        joints = chain(pose,digit,size)[1:]
        if not np.isfinite(joints).all():
            continue
        after = chain(following,digit,size)[1:]
        pad = .65*joints[2]+.35*joints[1]
        distance = np.hypot(xx-pad[0],yy-pad[1])/pitch
        if not (skin&(distance<pad_radius)).any() or not (color&(distance<pad_radius)).any():
            continue
        if sample_interiors:
            # A smooth finger pad can carry coherent flow with few corner features.
            x,y = pad.round().astype(int)
            if not (0<=x<w and 0<=y<h and skin[y,x]):
                continue
            lattice = (xx%2==0) & (yy%2==0)
            points = [np.argwhere(lattice & (area!=0) & (distance<radius))[:,::-1]
                        .astype(np.float32).reshape(-1,1,2)
                      for area,radius in zip(interiors,(.5,.8))]
        else:
            points = [cv2.goodFeaturesToTrack(gray,32,.001,2,mask=area*(distance<radius))
                      for area,radius in zip(interiors,(.6,1.25))]
        minimum = 4 if sample_interiors else 2
        if any(group is None or len(group)<minimum for group in points):
            continue
        seeds = np.concatenate([joints.astype(np.float32)[:,None],*points])
        forward,ok,_ = cv2.calcOpticalFlowPyrLK(gray,nxt,seeds,None,**lk)
        back,seen,_ = cv2.calcOpticalFlowPyrLK(nxt,gray,forward,None,**lk)
        valid = (ok&seen).ravel().astype(bool)&(np.linalg.norm(back-seeds,axis=2).ravel()<.6)
        if np.sum(valid[:3] & (np.linalg.norm(forward[:3,0]-after,axis=1)<.55*pitch))<2:
            continue
        residual = (forward[:,0]-seeds[:,0]@body[:,:2].T-body[:,2])/pitch
        boundary = 3+len(points[0])
        local = []
        for group,mask in zip((slice(3,boundary),slice(boundary,None)),end_masks):
            x,y = forward[group,0].round().astype(int).T
            inside = (x>=0)&(x<w)&(y>=0)&(y<h)
            keep = valid[group] & inside & mask[np.clip(y,0,h-1),np.clip(x,0,w-1)]
            local.append(residual[group][keep])
        if min(map(len,local))<minimum:
            continue
        finger,sticker = [np.median(v,axis=0) for v in local]
        speed,travel = np.linalg.norm(finger),np.linalg.norm(sticker)
        if travel>=(.02 if sample_interiors else .03) and .45*travel<=speed<=2.5*travel and finger@sticker>=.80*speed*travel:
            drivers[digit] = sticker/travel
    return drivers


def recover_rim_turn(obs, result, files):
    """Recover a missed or late onset from layer motion and one independently tracked finger."""
    trace = obs.get('body_trace')
    if not files or not trace or len(files)!=len(trace)+1 or result.get('bodyReview'):
        return result
    frames = {}
    def frame(i):
        if i not in frames:
            frames[i] = load_rgb(files[i])
        return frames[i]
    poses = {}
    stop = len(files)-8
    if result['onset'] is not None:
        # Keep downstream contact/timing evidence and require all three rim tracks
        # to finish before an existing, unsupported timing candidate.
        if result['driver'] is not None or result.get('stickerTimingReview'):
            return result
        stop = min(stop,int(np.searchsorted(obs['numbers'],result['onset'][0]))-5)
    for i in range(4,stop):
        window = trace[i-4:i+3]
        if any(row is None for row in window):
            continue
        residual = np.asarray(window)[:,2]
        if max(residual[:4])>.025 or not .008<=min(residual[4:])<=max(residual[4:])<=.04:
            continue
        prefix = sticker_body_motion(frame(i-3),frame(i))
        onset = sticker_body_motion(frame(i-3),frame(i+1))
        if prefix is None or onset is None or onset[2]<.025:
            continue
        if abs(onset[0]-onset[1])-abs(prefix[0]-prefix[1]) < .5:
            continue
        patches = [regional_travel(frame(k),frame(k+7)) for k in (i,i+1)]
        if any(v is None for v in patches):
            continue
        lengths = np.linalg.norm(patches,axis=2)
        if np.min(lengths)<.035 or min(np.max(lengths,axis=1))<.08:
            continue
        needed = [f for f in files[i:i+7] if f.stem not in poses]
        if needed:
            found = native_proposals(needed)
            if not found:
                return result
            poses.update(found)
        votes = [rim_drivers(frame(k),frame(k+4),poses.get(files[k].stem,{}).get('original',{}),
                             poses.get(files[k+4].stem,{}).get('original',{})) for k in range(i,i+3)]
        digits = set().union(*votes)
        if len(digits)!=1:
            continue
        digit = digits.pop()
        if any(digit not in vote for vote in votes):
            continue
        if min(u[digit]@v[digit] for u,v in zip(votes,votes[1:]))<.3:
            continue
        numbers = obs['numbers']
        return dict(result,onset=numbers[i:i+2].tolist(),driver=digit,rimReview=dict(previousOnset=result['onset'],
            movingSpans=[[int(numbers[k]),int(numbers[k+4])] for k in range(i,i+3)]))
    return result


def coherent_body_rotation(trace, anchor, files):
    """Check common rotation across the proposed start using longer, disjoint spans."""
    if anchor < 3 or anchor+6 >= len(files):
        return False
    # Clearing the only opening candidate affects the entire window. Preserve
    # it if another interval could contain an independent or unobserved turn.
    if any(row is None for row in trace):
        return False
    motion = np.asarray(trace)
    if (not np.isfinite(motion).all() or np.max(motion[:,2]) > .05
            or np.max(np.abs(motion[:,0]-motion[:,1])) > 1.5):
        return False
    nearby = motion[anchor-3:anchor+6]
    upper, body, _, _ = nearby.T
    direction = np.sign(np.median(body))
    if (min(direction*upper) < .3 or min(direction*body) < .3
            or np.median(abs(upper-body)) > .5):
        return False
    frames = [load_rgb(files[i]) for i in range(anchor-3,anchor+7,3)]
    for first, last in zip(frames,frames[1:]):
        span = sticker_body_motion(first,last)
        if span is None:
            return False
        layer, base, drift, travel = span
        if (min(direction*layer,direction*base) < 2 or abs(layer-base) > 1
                or drift > .3*travel or drift > .05):
            return False
    return True


def confirm_at_rim(obs, result, files):
    """Identify an unresolved finger at a detected boundary using reciprocal pad tracks."""
    if result['driver'] is not None or result['onset'] is None:
        return result
    numbers = obs['numbers']
    anchor = int(np.searchsorted(numbers,result['onset'][0]))
    if anchor < 3 or anchor+2 >= len(files):
        return result
    # This fallback targets a fast or occluded launch where the layer fit drops out.
    if all(row is not None for row in obs['body_trace'][anchor:anchor+2]):
        return result
    paths = files[anchor-3:anchor+3]
    frames = [load_rgb(path) for path in paths]
    # Require two separated patches to depart from the previous still interval.
    spans = [regional_travel(frames[a],frames[b]) for a,b in ((0,2),(2,4),(3,5))]
    if any(v is None for v in spans):
        return result
    quiet, first, second = (np.linalg.norm(v,axis=1) for v in spans)
    if max(quiet) > .025 or min(first) < .03 or min(second) < .03:
        return result
    poses = native_proposals(paths[2:])
    if not poses:
        return result
    def contacts(a,b):
        return rim_drivers(frames[a],frames[b],poses.get(paths[a].stem,{}).get('original',{}),
                           poses.get(paths[b].stem,{}).get('original',{}))
    # The longer forward track, the onset interval in both directions, and
    # the continuation must all identify the same unique finger.
    tracks = [contacts(a,b) for a,b in ((2,4),(3,4),(4,3),(3,5))]
    candidates = set(tracks[0])
    if len(candidates) != 1 or any(set(track)!=candidates for track in tracks[1:]):
        return result
    digit, = candidates
    approach, launch, reverse, following = [track[digit] for track in tracks]
    if min(approach@launch,-reverse@launch,following@launch) < .8:
        return result
    return dict(result,driver=digit,reciprocalRimReview=dict(
        spans=[[int(paths[a].stem),int(paths[b].stem)] for a,b in ((2,4),(3,4),(4,3),(3,5))]))


def distal_bend(view, digit, size):
    joints = chain(view,digit,size)[1:]
    bones = np.diff(joints,axis=0)
    lengths = np.linalg.norm(bones,axis=1)
    if not np.isfinite(lengths).all() or min(lengths)<2:
        return None
    return float(np.degrees(np.arccos(np.clip(bones[0]@bones[1]/np.prod(lengths),-1,1))))


def flexing_rim_driver(frames, paths, poses, previous):
    """Cross-hand correction requires early co-motion and subsequent selective flexion."""
    if len(frames)<9:
        return None
    views = [poses.get(path.stem,{}).get('original',{}) for path in paths]
    size = np.array(frames[0].shape[:2][::-1])
    # Preserve a competing finger that is actually trackable at the proposed start.
    if any(np.isfinite(chain(view,previous,size)[2:]).all() for view in views[3:6]):
        return None
    tracks = [rim_drivers(frames[i],frames[i+1],views[i],views[i+1],sample_interiors=True)
              for i in (3,4,5)]
    if len(tracks[0])!=1:
        return None
    digit, = tracks[0]
    if digit[0]==previous[0] or any(set(track)!={digit} for track in tracks[1:]):
        return None
    if min(tracks[0][digit]@track[digit] for track in tracks[1:]) < .8:
        return None
    rival = digit[0]+('3' if digit[1]=='2' else '2')
    driver_angles = [distal_bend(views[i],digit,size) for i in (3,6,8)]
    rival_angles = [distal_bend(views[i],rival,size) for i in (3,6,8)]
    if None in driver_angles or None in rival_angles:
        return None
    early, midway, late = driver_angles
    if midway-early>=3 and late-midway>=3 and late-early>=8 and np.ptp(rival_angles)<5:
        return digit
    return None


def review_flexing_departure(obs, result, files):
    previous = result['driver']
    if (not previous or result.get('bilateralReview',{}).get('finger',{}).get(previous)!=0
            or result.get('pairReview',{}).get('surfaceSupport',{}).get(previous,1)>.5):
        return result
    numbers, trace = obs['numbers'], obs['body_trace']
    anchor = int(np.searchsorted(numbers,result['onset'][0]))
    first = 4
    while (start := rising_travel_start(trace,anchor,first=first)) is not None:
        first = start+1
        release = [row[2] for row in trace[start:start+3]]
        if not (release[0]<release[1]<release[2] and release[2]>1.6*release[0]):
            continue
        paths = files[start-3:start+6]
        if len(paths)<9:
            continue
        poses = native_proposals(paths)
        if poses:
            digit = flexing_rim_driver([load_rgb(path) for path in paths],paths,poses,previous)
            if digit:
                return dict(result,onset=numbers[start:start+2].tolist(),driver=digit,
                            rimFlexionReview=dict(previousOnset=result['onset'],previousDriver=previous,
                                                  contactFrames=numbers[start:start+4].tolist()))
    return result


def trace_loaded_contact(obs, result, files):
    """Trace a confirmed pad back across a weak start using the same reference image."""
    review = result.get('precontactReview')
    if not review or not result['driver']:
        return result
    numbers = obs['numbers']
    anchor = int(np.searchsorted(numbers,result['onset'][0]))
    peak = int(np.searchsorted(numbers,review['confirmedInterval'][0]))
    row = obs['body_trace'][peak]
    if row is None:
        return result
    direction = np.sign(row[0]-row[1])
    for start in range(max(1,anchor-5),anchor):
        if not all(int(n) in review['precontactFrames'] for n in numbers[start-1:start+1]):
            continue
        paths = files[start-1:start+3]
        if len(paths)!=4:
            continue
        frames = [load_rgb(path) for path in paths]
        spans = [sticker_body_motion(frames[0],frame) for frame in frames[1:]]
        if any(span is None for span in spans):
            continue
        angles = [direction*(span[0]-span[1]) for span in spans]
        travel = [span[2] for span in spans]
        if (abs(angles[0])>.3 or travel[0]>.02 or angles[1]-angles[0]<.55
                or angles[2]-angles[1]<.15 or min(np.diff(travel))<.007):
            continue
        poses = native_proposals(paths[:3])
        def moving(i):
            votes = contact_interval(frames[i],frames[i+1],poses.get(paths[i].stem,{}),
                                     poses.get(paths[i+1].stem,{}))
            return {digit for digit,value in votes.items() if value[0]}
        if poses and moving(0)==moving(1)=={result['driver']}:
            return dict(result,onset=numbers[start:start+2].tolist(),
                        weakContactReview=dict(previousOnset=result['onset'],
                            referenceFrame=int(numbers[start-1]),relativeAngles=angles))
    return result


def _review_timing(obs, result, files):
    if result['onset'] is None:
        return recover_rim_turn(obs,result,files)
    reviewed = _review_slow_release(obs,result,files)
    if reviewed is not result or not files or result['onset'] is None:
        return reviewed
    trace = obs.get('body_trace')
    if not trace or len(trace)+1 != len(files):
        return result
    numbers = obs['numbers']
    anchor = int(np.searchsorted(numbers,result['onset'][0]))
    start = rising_travel_start(trace,anchor)
    if start is None or start+4 >= len(files):
        return recover_rim_turn(obs,result,files)
    paths = files[start-3:start+8]
    frames = [load_rgb(path) for path in paths]
    poses = native_proposals(paths)
    evidence = dict(previousOnset=result['onset'],previousDriver=result['driver'])
    onset = numbers[start:start+2].tolist()
    if poses:
        def contact(i, gap):
            return contact_interval(frames[i],frames[i+gap],poses.get(paths[i].stem,{}),
                                    poses.get(paths[i+gap].stem,{}))
        held = [contact(i,1) for i in range(3)]
        # Use the first three overlapping two-interval tracks. A finger that
        # only enters when the stroke is already strong cannot win this vote.
        pushing = [contact(i,2) for i in range(3,6)]
        candidates = [digit for digit in DIGITS if all(digit in row for row in held)
                      and all(digit in row and row[digit][0] for row in pushing)]
        if len(candidates)==1:
            digit = candidates[0]
            previous = result['driver']
            rival_moved = any(v[0] for row in pushing for d,v in row.items() if d!=digit)
            supported = previous in (None,digit)
            confirmations = []
            if not supported:
                neighbor = digit[0]+('3' if digit[1]=='2' else '2')
                size = np.array(frames[0].shape[:2][::-1])
                supported = all(distinguishable_fingers(poses.get(paths[i].stem,{}).get('original',{}),
                                    digit,neighbor,size) for i in (1,3,5))
                if supported and previous[0]!=digit[0]:
                    # An opposing hand may be bracing the cube. Require the new pad to
                    # keep following on successive single exposures as well, and keep
                    # a previous decision backed by direct bilateral motion evidence.
                    bilateral = result.get('bilateralReview',{}).get('finger',{})
                    if bilateral.get(previous)!=0:
                        return result
                    for i in range(5,len(frames)-1):
                        sample = contact(i,1)
                        if sample.get(digit,(False,))[0] and not any(
                                v[0] for d,v in sample.items() if d!=digit):
                            confirmations.append(i)
                    supported = any(i+1 in confirmations for i in confirmations)
            if supported and not rival_moved:
                return dict(result,onset=onset,driver=digit,earlyContactReview=dict(evidence,
                    heldFrames=numbers[start-3:start].tolist(),
                    movingSpans=[numbers[i:i+3:2].tolist() for i in range(start,start+3)],
                    crossHandConfirmation=[int(numbers[start-3+i]) for i in confirmations]))
    if result['driver'] is None and sustained_regional_travel(frames,3):
        return dict(result,onset=onset,stickerTimingReview=dict(evidence,
                    confirmedInterval=numbers[start+2:start+4].tolist()))
    return recover_rim_turn(obs,result,files)


def upper_travel(first, last):
    """Estimate upper-sticker travel even when the turning surface cannot fit a single affine."""
    tracks = sticker_tracks(first,last)
    if tracks is None:
        return None
    src,dst,pitch = tracks
    lower = src[:,1]>=np.percentile(src[:,1],65)
    upper = src[:,1]<np.median(src[:,1])
    body = surface_fit(src[lower],dst[lower],pitch)
    if body is None or upper.sum()<4 or np.ptp(src[upper,0])<1.5*pitch:
        return None
    error = np.linalg.norm(dst-src@body[:,:2].T-body[:,2],axis=1)/pitch
    if np.median(error[lower])>.035:
        return None
    return float(np.median(error[upper]))


def short_layer_departure(trace, files):
    """Confirm an accelerating layer before its tracks disappear in the fast turn."""
    for start in range(4,len(trace)-3):
        if trace[start+3] is not None:
            continue
        samples = trace[start-4:start+3]
        if any(row is None for row in samples):
            continue
        upper,body,relative,_ = np.asarray(samples).T
        delta = upper-body
        if (max(relative[:4])>.018 or max(abs(delta[:4]))>.35
                or min(delta[4:]*np.sign(delta[-1]))<.10 or abs(delta[4])<.20
                or abs(delta[-1])<.75 or abs(upper[-1])<2*abs(body[-1])):
            continue
        if not (.012<=relative[4]<relative[5]<relative[6] and relative[6]>=.035):
            continue
        # Refit the surfaces directly from one quiet exposure. Summing pairwise
        # residuals would also accumulate registration noise and camera drift.
        quiet = load_rgb(files[start-4])
        spans = [sticker_body_motion(quiet,load_rgb(path)) for path in files[start:start+4]]
        if any(row is None for row in spans):
            continue
        before,first,second,third = [row[2] for row in spans]
        if (before<.025 and first>=max(.025,1.5*before)
                and second>=1.2*first and third>=max(.06,1.2*second)
                and (spans[-1][0]-spans[-1][1])*np.sign(delta[-1])>=.6):
            return start
    return None


def interrupted_layer_start(trace, files, stop):
    """A fast layer can keep point tracks after its upper-surface fit breaks."""
    # Verify only plausible transitions. A missing fit alone can also be occlusion.
    for i in range(4,min(stop,len(trace)-3)):
        prior = trace[i-4:i]
        if any(row is None or row[2]>.04 for row in prior):
            continue
        if all(row is not None for row in trace[i:i+3]):
            continue
        fits = (row for row in trace[i-2:i+2] if row is not None)
        nearby = [upper-body for upper,body,_,_ in fits
                  if abs(upper-body)>.35 and abs(upper)>1.5*abs(body)]
        if len(nearby)<2 or min(nearby)*max(nearby)<=0:
            continue
        frames = [load_rgb(f) for f in files[i-1:i+5]]
        travel = [upper_travel(a,b) for a,b in zip(frames,frames[1:])]
        if any(v is None or not np.isfinite(v) for v in travel):
            continue
        before, first, second, third, fourth = travel
        if (first>max(.035,2*before) and second>1.2*first and third>1.15*second
                and fourth>=third and fourth>.15):
            return i
    return None


def decaying_tail(travel):
    """An initial burst must decay into a measured hold with no intervening launch."""
    if len(travel)<8 or any(v is None or not np.isfinite(v) for v in travel):
        return False
    peak, next_step, third = travel[:3]
    return (peak>.08 and 0<third<.8*next_step and next_step<.65*peak
            and max(travel[3:5])<.4*peak and max(travel[5:])<min(.045,.3*peak))


def cropped_contact(frames, paths, poses, previous):
    # Require contact on both adjacent intervals in two orientations of the
    # same crop. A label that switches digits during occlusion cannot win.
    views = [poses.get(path.stem,{}) for path in paths]
    if not all(views):
        return None
    size = np.array(frames[0].shape[:2][::-1])
    for side, other in [('left','right'),('right','left')]:
        votes = []
        for suffix in ('Upright','Inverted'):
            key = side+suffix
            for i in (1,2):
                votes.append(rim_drivers(frames[i],frames[i+1],views[i].get(key,{}),
                                         views[i+1].get(key,{}),sample_interiors=True,pad_radius=.75))
        if len(votes[0])!=1 or any(v.keys()!=votes[0].keys() for v in votes[1:]):
            continue
        digit, = votes[0]
        if digit[0]==previous[0] or any(v[digit]@votes[0][digit]<.7 for v in votes[1:]):
            continue
        # The overlapping crops may see the same hand. Check the old candidate
        # on a spatially separate chain and reject competing local contact.
        support = [v.get(other+'Upright',{}) for v in views]
        if not all(np.isfinite(chain(v,previous,size)[1:]).all() for v in support[:2]):
            continue
        poses_agree = True
        for i in (0,1,2):
            a,b = [chain(views[i].get(side+suffix,{}),digit,size)[1:] for suffix in ('Upright','Inverted')]
            scale = np.median(np.linalg.norm(np.diff(a,axis=0),axis=1))
            other_pip = chain(support[i],previous,size)[1]
            # The support chain may disappear after release; the two preceding
            # exposures establish separation. Check it again wherever visible.
            overlap = np.isfinite(other_pip).all() and np.linalg.norm(a[0]-other_pip)<2*scale
            if not np.isfinite([a,b]).all() or scale<2 or np.max(np.linalg.norm(a-b,axis=1))>scale or overlap:
                poses_agree = False
                break
        if not poses_agree:
            continue
        for suffix in ('Upright','Inverted'):
            key = other+suffix
            if any(rim_drivers(frames[i],frames[i+1],views[i].get(key,{}),views[i+1].get(key,{}),
                               sample_interiors=True,pad_radius=.75) for i in (1,2)):
                break
        else:
            return digit
    return None


def review_measured_contact(obs, result, files):
    previous = result['driver']
    if (not previous or obs.get('measured')!=result['onset']
            or result.get('bilateralReview',{}).get('finger',{}).get(previous)!=0):
        return result
    paired = result.get('pairReview',{}).get('votes',{})
    if not paired or max(paired.values())>.4:
        return result
    numbers = obs['numbers']
    i = int(np.searchsorted(numbers,result['onset'][0]))
    trace = obs['body_trace']
    if (i<2 or i+3>=len(files) or trace[i] is None or trace[i-1] is None
            or trace[i][2]<.025 or trace[i][2]<1.5*trace[i-1][2]):
        return result
    paths = files[i-1:i+3]
    poses = native_proposals(paths,split=True)
    if poses:
        digit = cropped_contact([load_rgb(path) for path in paths],paths,poses,previous)
        if digit:
            return dict(result,driver=digit,cropContactReview=dict(previousDriver=previous,
                        contactFrames=numbers[i:i+3].tolist()))
    return result


def precontact_review(obs, result, files):
    trace = obs.get('body_trace')
    if not files or not trace or len(files)!=len(trace)+1:
        return _review_timing(obs,result,files)
    if result['onset'] is not None:
        anchor = int(np.searchsorted(obs['numbers'],result['onset'][0]))
        if (anchor==0 and result['driver'] is None and obs.get('measured') is None
                and obs.get('corner_start') is None and len(files)>=9):
            first = load_rgb(files[0])
            travel = []
            for path in files[1:]:
                last = load_rgb(path)
                step = upper_travel(first,last)
                if step is None or (not travel and step<=.08):
                    break
                travel.append(step)
                first = last
            if len(travel)==len(trace) and decaying_tail(travel):
                return dict(onset=None,driver=None,bodyReview=dict(previousOnset=result['onset'],
                            evidence='decaying-motion-at-window-start',upperTravel=travel))
        if coherent_body_rotation(trace,anchor,files):
            return dict(onset=None, driver=None, bodyReview=dict(previousOnset=result['onset'],
                        previousDriver=result['driver'], evidence='sustained-common-rotation'))
    reviewed = review_flexing_departure(obs,_review_timing(obs,result,files),files)
    reviewed = trace_loaded_contact(obs,reviewed,files)
    return review_measured_contact(obs,confirm_at_rim(obs,reviewed,files),files)


def continued_tail(before, inside):
    """A moving prefix and a settling burst with no second departure in the window."""
    if len(before) < 4 or len(inside) < 8:
        return False
    if any(v is None or not np.isfinite(v) for v in [*before[-4:], *inside]):
        return False
    if min(before[-4:]) <= .035 or np.median(before[-4:]) <= .05:
        return False
    # A brief dip is possible during the release, but a settled interval
    # between the prior motion and the peak permits a new opening.
    peak = int(np.argmax(inside[:4]))
    while peak < 3 and inside[peak+1] >= .95*inside[peak]:
        peak += 1
    return min(inside[:peak+1]) > .035 and decaying_tail(inside[peak:])


def loaded_rim_contact(frames, paths, poses):
    """Follow a loaded pad for two intervals before its corroborated launch."""
    views = [poses.get(path.stem,{}) for path in paths]
    size = np.array(frames[0].shape[:2][::-1])
    votes = {}
    for crop in ('left','right'):
        for orientation in ('Upright','Inverted'):
            key = crop + orientation
            votes[key] = [rim_drivers(frames[i],frames[i+1],views[i].get(key,{}),
                                      views[i+1].get(key,{}),sample_interiors=True,pad_radius=.75)
                          for i in range(3)]
    for crop, opposite in [('left','right'),('right','left')]:
        upright,inverted = [votes[crop+suffix] for suffix in ('Upright','Inverted')]
        if len(upright[-1]) != 1 or upright[-1].keys() != inverted[-1].keys():
            continue
        digit, = upright[-1]
        direction = upright[-1][digit]
        if any(v for suffix in ('Upright','Inverted') for v in votes[opposite+suffix]):
            continue
        if any(key!=digit or direction@vector < .7 for v in upright+inverted for key,vector in v.items()):
            continue
        if not any(all(digit in v for v in track) for track in (upright,inverted)):
            continue
        other_digit = ('L' if digit[0]=='R' else 'R')+digit[1]
        for view in views[:3]:
            a,b = [chain(view.get(crop+suffix,{}),digit,size)[1:] for suffix in ('Upright','Inverted')]
            span = np.median(np.linalg.norm(np.diff(a,axis=0),axis=1))
            if not np.isfinite([a,b]).all() or span<2 or np.max(np.linalg.norm(a-b,axis=1))>span:
                break
            supports = [chain(view.get(opposite+suffix,{}),other_digit,size)[1:] for suffix in ('Upright','Inverted')]
            if not any(np.isfinite(hand).all() and np.linalg.norm(hand[0]-a[0])>2*span for hand in supports):
                break
        else:
            return digit
    return None


def review_window_context(obs, result, prefix):
    files = obs['rgb_paths']
    anchor = int(np.searchsorted(obs['numbers'], result['onset'][0]))
    if len(prefix) >= 4 and anchor <= 1 and obs['measured'] is None and obs['corner_start'] is None:
        paths = prefix[-4:] + files
        frames = [load_rgb(path) for path in paths]
        travel = [upper_travel(a,b) for a,b in zip(frames,frames[1:])]
        if continued_tail(travel[:4], travel[4:]):
            return dict(onset=None, driver=None, bodyReview=dict(previousOnset=result['onset'],
                        evidence='layer-already-moving-before-window', prefixTravel=travel[:4]))
    # Find the first sustained rise near an unresolved onset. The quiet
    # period can extend into the real prefix if the window starts mid-grip.
    paths = prefix + files
    center = len(prefix) + anchor
    lo, hi = max(0, center-6), min(len(paths), center+5)
    frames = [load_rgb(path) for path in paths[lo:hi]]
    travel = [upper_travel(a,b) for a,b in zip(frames,frames[1:])]
    candidates = []
    for j in range(3,len(travel)-2):
        offset = lo+j
        if offset < len(prefix) or abs(offset-center)>3:
            continue
        prior = travel[j-3:j]
        start, following, release = travel[j:j+3]
        if any(v is None for v in [*prior, start, following, release]):
            continue
        if (max(prior)<.03 and start>=.03 and following>1.35*start and release>1.35*following):
            candidates.append(j)
    if len(candidates)!=1:
        return result
    j, = candidates
    sample = paths[lo+j-1:lo+j+3]
    approach = paths[lo+j-2:lo+j+2]
    poses = native_proposals(paths[lo+j-2:lo+j+3], split=True)
    if not poses:
        return result
    images = frames[j-1:j+3]
    # Reuse the two-view contact test. Both orientations must agree on the
    # active finger while a separate opposing chain remains visible.
    supported = {digit for other in ('L2','L3','R2','R3')
                 if (digit := cropped_contact(images,sample,poses,other)) is not None}
    loaded = loaded_rim_contact(frames[j-2:j+2],approach,poses)
    if loaded:
        supported.add(loaded)
    if len(supported)!=1:
        return result
    digit, = supported
    onset = [int(path.stem) for path in sample[1:3]]
    return dict(result,onset=onset,driver=digit,windowContactReview=dict(
                previousOnset=result['onset'], contactFrames=[int(path.stem) for path in (approach if loaded else sample[1:])]))
