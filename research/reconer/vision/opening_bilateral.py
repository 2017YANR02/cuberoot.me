"""Review the moving hand and its index/middle finger from matched RGB sequences."""
import json
from pathlib import Path

import cv2
import numpy as np

from joint_crops import load_rgb
from opening_pair_review import DIGITS
from opening_templates import registration_image

PHASES = np.array([0,2,4,6])
MIN_HAND_SUPPORT = .30


def view_layout(frames):
    return np.stack([cv2.resize(frame, (24, 16), interpolation=cv2.INTER_AREA) for frame in frames])


def view_distance(layout, cameras, exclude=None):
    # Each camera casts one vote even when all four poses look similar.
    error = np.abs(cameras.astype(np.int16) - layout).mean(axis=(2, 3, 4)).min(axis=1)
    if exclude is not None:
        error[exclude] = np.inf
    return np.partition(error, 1)[1]


def bilateral_bank(records):
    def coverage(region, size):
        return cv2.resize(np.uint8(region) * 255, size, interpolation=cv2.INTER_AREA)

    groups = {}
    for rec in records:
        digit = rec['driver']
        if digit is None:
            continue
        folder = Path(rec['directory'])
        labels = json.loads((folder/'labels.json').read_text())
        moving = np.flatnonzero(np.abs(np.diff([row['degree'] for row in labels]))>.001)
        if not len(moving) or moving[0]+PHASES[-1]>=len(labels):
            raise ValueError('Incomplete reference opening')
        phases = moving[0]+PHASES
        with np.load(folder/'frontmost.npz',allow_pickle=False) as data:
            frontmost = data['mask']
            if len(frontmost) != len(labels):
                raise ValueError(f'Frame labels and surface masks differ in length in {folder}')
            masks = frontmost[phases]
        images, hands, fingers = [],[],[]
        for i,mask in zip(phases,masks):
            frame = load_rgb(folder/f"{labels[i]['frame']:03}.png")
            image = registration_image(frame)
            if frame.shape[:2] != mask.shape:
                raise ValueError(f'RGB frame and surface mask differ in size in {folder}')
            size = image.shape[::-1]
            hands.append([coverage((mask >= code) & (mask <= code + 5), size) for code in (100, 110)])
            fingers.append([coverage(np.isin(mask, codes), size) for codes in ((102, 103), (112, 113))])
            images.append(image)
        group = groups.setdefault(rec['group'],{})
        if digit in group:
            raise ValueError('Duplicate hand-motion reference within one camera group')
        group[digit] = images,hands,fingers
    if len(groups)<3 or any(set(group)!=set(DIGITS) for group in groups.values()):
        raise ValueError('Need three or more cameras, each with four matched opening fingers')
    bank = {key: np.uint8([[group[d][i] for d in DIGITS] for group in groups.values()])
            for i, key in enumerate(('images', 'hands', 'fingers'))}
    layouts = np.array([[view_layout(pose) for pose in camera] for camera in bank['images']])
    # Calibrate the range of hand placements that transfers between cameras without
    # using identities, test frames or the held camera's own reference images.
    distances = [view_distance(pose, layouts, exclude=i)
                 for i, camera in enumerate(layouts) for pose in camera]
    bank['layouts'] = layouts
    bank['view_cut'] = np.percentile(distances, 95)
    return bank


def compare_role(query, reference, hands, fingers, side):
    """Compare the evolution after registration, using only projected hand regions."""
    change = np.diff(reference,axis=0)
    observed = np.diff(query,axis=0)
    tissue = np.maximum(hands[:-1],hands[1:])
    digits = np.maximum(fingers[:-1,side],fingers[1:,side])
    # The non-moving hand supplies a local baseline for changes caused by
    # camera motion. Exclude areas where the two projected hands overlap.
    exclusive = np.maximum(tissue-tissue[:,::-1],0.)
    energy = (exclusive*np.minimum(observed[:,None]**2,3600.)).sum(axis=(2,3))
    energy /= np.maximum(exclusive.sum(axis=(2,3)),1.)
    active, other = energy[:,side],energy[:,1-side]
    hand = (active-other)/(active+other+16.)
    # Use a signed motion match at anatomically labeled fingers, so a static
    # finger with a similar silhouette cannot confirm an identity.
    weight = digits*np.minimum(np.abs(change),64.)
    dot = (weight*change*observed).sum(axis=(1,2))
    power = (weight*(change**2+observed**2+36.)).sum(axis=(1,2))
    finger = 2*dot/np.maximum(power,1.)
    return np.array([np.median(hand),np.median(finger)])


def bilateral_scores(obs, start, bank):
    if start<0 or start+PHASES[-1]>=len(obs['registration']):
        return np.zeros((4,4))
    query = np.uint8([obs['registration'][i] for i in start+PHASES])
    if view_distance(view_layout(query), bank['layouts']) > bank['view_cut']:
        return np.zeros((4, 4))
    refs = bank['images']
    error = np.abs(refs[:,:,0].astype(np.int16)-query[0]).mean(axis=(2,3)).min(axis=1)
    best = np.argsort(error)[:5]
    h,w = query.shape[1:]
    yy,xx = np.indices((h,w),dtype=np.float32)
    grid = np.dstack([xx,yy])
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST)
    dis.setFinestScale(0)
    views = []
    for g in best:
        votes = []
        for d,ref in enumerate(refs[g]):
            hands = bank['hands'][g,d].astype(np.float32)/255.
            fingers = bank['fingers'][g,d].astype(np.float32)/255.
            anchors = []
            for phase in (0,-1):
                warp = grid+dis.calc(ref[phase],query[phase],None)
                aligned = np.float32([cv2.remap(q,warp,None,cv2.INTER_LINEAR,
                                                borderMode=cv2.BORDER_REPLICATE) for q in query])
                anchors.append(compare_role(aligned,ref.astype(np.float32),hands,fingers,d//2))
            votes.append(np.minimum(*anchors))
        for side in (0,1):
            ix = 2*side
            pair = slice(ix,ix+2)
            contrast = digit_contrast(query,refs[g,pair],bank['fingers'][g,pair],grid,dis,side)
            votes[ix] = np.r_[votes[ix],contrast]
            votes[ix+1] = np.r_[votes[ix+1],-contrast]
        views.append(votes)
    return np.median(views,axis=0)


def digit_contrast(query, roles, fingers, grid, dis, side):
    """Measure which finger's shape and motion distinguish the matched same-hand turns."""
    region = fingers[:,:,side].max(axis=0).astype(np.float32)/255.
    poses = roles.astype(np.float32)
    # Both candidate fingers share each geometric placement and visibility weight.
    difference = poses[0]-poses[1]
    anchors = []
    for phase in (0,-1):
        template = poses[:,phase].mean(axis=0).astype(np.uint8)
        warp = grid+dis.calc(template,query[phase],None)
        aligned = np.float32([cv2.remap(q,warp,None,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE) for q in query])
        weight = np.minimum(np.abs(difference),64.)*region
        distance = np.abs(aligned-poses)
        shape = ((distance[1]-distance[0])*weight).sum(axis=(1,2))
        shape /= np.maximum(1.,(weight*(np.abs(difference)+12.)).sum(axis=(1,2)))
        movement = np.diff(poses,axis=1)
        delta = movement[0]-movement[1]
        weight = np.minimum(np.abs(delta),64.)*np.maximum(region[:-1],region[1:])
        motion_error = np.abs(np.diff(aligned,axis=0)-movement)
        motion = ((motion_error[1]-motion_error[0])*weight).sum(axis=(1,2))
        motion /= np.maximum(1.,(weight*(np.abs(delta)+12.)).sum(axis=(1,2)))
        anchors.append([np.median(shape),np.median(motion)])
    return np.mean(anchors,axis=0)


def bilateral_evidence(obs, start, bank):
    """Confirm the same hand and finger at the selected onset and an adjacent alignment."""
    if start < 0 or start >= len(obs['motion']):
        return np.zeros(4),np.zeros(4)
    first = obs['numbers'][start]
    anchored = any(t and abs(t[0]-first)<=1 for t in (obs.get('corner_start'),obs.get('measured')))
    if not anchored and sum(len(row[0])>=5 for row in obs['corner_layer'][start:start+5])<2:
        return np.zeros(4),np.zeros(4)
    current = bilateral_scores(obs,start,bank)
    adjacent = [bilateral_scores(obs,i,bank) for i in (start-1,start+1)
                if i>=0 and i+PHASES[-1]<len(obs['registration'])]
    if not adjacent:
        return np.zeros(4),np.zeros(4)
    hands,digits = [],[]
    for other in adjacent:
        confirmed = np.minimum(current,other)
        # Both digit placements on one hand must register activity; placements
        # on the competing hand must independently register less movement.
        same = confirmed[:,0].reshape(2,2).min(axis=1)
        opposite = -np.maximum(current[:,0],other[:,0]).reshape(2,2).max(axis=1)[::-1]
        hand = np.repeat(np.minimum(same,opposite),2)
        hands.append(hand)
        digits.append(np.minimum(hand,confirmed[:,1:].min(axis=1)))
    return np.maximum(0.,np.max(hands,axis=0)),np.maximum(0.,np.max(digits,axis=0))


def adjudicate(driver, hands, digits, hand_cut, finger_cut):
    hand = int(np.argmax(hands))//2
    rank = np.argsort(-digits)
    best = rank[0]
    if best//2==hand and hands[best]>=MIN_HAND_SUPPORT and digits[best]-digits[rank[1]]>=finger_cut:
        return DIGITS[best]
    if hands[2*hand]>=hand_cut and driver is not None and DIGITS.index(driver)//2!=hand:
        return None
    return driver
