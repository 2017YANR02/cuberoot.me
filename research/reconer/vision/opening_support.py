"""Compare both fingers during a layer turn, including slip at the supporting pad."""
import json
from pathlib import Path

import cv2
import numpy as np

from opening_pair_review import DIGITS
from tip_references import tip_features

OFFSETS = np.array([0, 2, 4, 6])


def fixed_cube_frames(obs, start):
    """Align each exposure to the cube body using the stationary sticker displacement."""
    if start < 0 or start + OFFSETS[-1] >= len(obs['registration']):
        return None
    origin = np.zeros(2)
    images, shifts = [], []
    for offset in range(OFFSETS[-1]+1):
        if offset:
            i = start+offset-1
            corner = obs['corner_layer'][i]
            origin += corner[2] if len(corner[0]) else obs['local_layer'][i][2]
        if offset in OFFSETS:
            frame = obs['registration'][start+offset]
            matrix = np.float32([[1,0,-origin[0]], [0,1,-origin[1]]])
            images.append(cv2.warpAffine(frame,matrix,frame.shape[::-1],borderMode=cv2.BORDER_REPLICATE))
            shifts.append(matrix)
    return np.asarray(images),shifts


def layer_spin(obs, start):
    """Require at least two sticker intervals with a consistent angular direction."""
    signs = [s for s in obs['sticker_spins'][start:start+OFFSETS[-1]] if s]
    if len(signs)>=2 and all(sign==signs[0] for sign in signs):
        return signs[0]
    return 0


def support_bank(records, atlas, observe):
    """Store matched four-role motion on anatomically identified index and middle fingers."""
    groups = {}
    for rec in records:
        digit = rec['driver']
        if digit is None:
            continue
        folder = Path(rec['directory'])
        labels = json.loads((folder/'labels.json').read_text())
        starts = np.flatnonzero(np.abs(np.diff([r['degree'] for r in labels]))>.001)
        if not len(starts):
            raise ValueError('Missing opening in support reference')
        start = int(starts[0])
        obs = observe(folder,atlas,fps=rec.get('fps',30))
        if not np.array_equal(obs['numbers'],[r['frame'] for r in labels]):
            raise ValueError('Blender labels must match the numbered RGB exposures')
        aligned = fixed_cube_frames(obs,start)
        if aligned is None:
            raise ValueError('Support reference needs six exposures after onset')
        images,shifts = aligned
        h,w = images.shape[1:]
        with np.load(folder/'frontmost.npz',allow_pickle=False) as data:
            front = data['mask'][start+OFFSETS]
            distal = data['distal'][start+OFFSETS]
        masks = []
        for code in ((102,103) if digit[0]=='L' else (112,113)):
            areas = []
            for visible,tip,shift in zip(front,distal,shifts):
                # Use the visible distal end and neighboring skin of the same finger.
                patch = cv2.dilate(np.uint8((visible==code)&(tip==code)), np.ones((9,9),np.uint8))
                cover = cv2.resize(np.float32(patch*(visible==code)),(w,h),interpolation=cv2.INTER_AREA)
                areas.append(cv2.warpAffine(np.uint8(255*cover),shift,(w,h)))
            masks.append(areas)
        group = groups.setdefault(rec['group'],{})
        if digit in group:
            raise ValueError('Each support reference camera needs one clip per finger')
        group[digit] = images,masks
    if len(groups)<2 or any(set(rows)!=set(DIGITS) for rows in groups.values()):
        raise ValueError('Need matched four-finger turns at two or more training cameras')
    return dict(images=np.uint8([[rows[d][0] for d in DIGITS] for rows in groups.values()]),
                masks=np.uint8([[rows[d][1] for d in DIGITS] for rows in groups.values()]),
                cameras=np.array(list(groups)))


def paired_motion_advantage(roles, observed, masks):
    """Measure motion unique to each proposed driver within both visible finger regions."""
    evidence = []
    for early,late in ((0,1),(1,2),(2,3),(0,2),(1,3)):
        movement = roles[:,late]-roles[:,early]
        measured = observed[late]-observed[early]
        contrast = np.minimum(np.abs(movement[0]-movement[1]),64.)
        areas = np.maximum(masks[:,early],masks[:,late])
        weights = areas*contrast
        mass = np.maximum(weights.sum(axis=(1,2)),1.)
        # Compare motion profiles of both physical fingers, including
        # the observed displacement of a slipping supporting finger.
        similarity = []
        for expected in movement:
            numerator = (weights*expected*measured).sum(axis=(1,2))
            energy = (weights*(expected**2+measured**2)).sum(axis=(1,2))
            similarity.append(2*numerator/(energy+36.*mass))
        similarity = np.array(similarity)
        advantage = np.minimum(similarity,similarity-similarity[::-1])
        evidence.append(advantage.min(axis=1))
    # Two non-overlapping intervals must favor the same swapped role.
    early,mid,late,first_half,second_half = evidence
    return np.maximum.reduce([np.minimum(early,mid),np.minimum(mid,late),
                              np.minimum(first_half,late),np.minimum(early,second_half)])



def support_scores(obs, start, bank, *, reflected=False):
    if not layer_spin(obs,start):
        return np.zeros(4)
    return registered_role_scores(obs,start,bank,reflected=reflected)


def registered_role_scores(obs, start, bank, *, reflected=False, inverted=False):
    """Compare distal motion after the caller has verified an actual layer turn."""
    aligned = fixed_cube_frames(obs,start)
    if aligned is None:
        return np.zeros(4)
    query,_ = aligned
    if inverted:
        query = query[:, ::-1, ::-1].copy()
    if reflected:
        query = query[:, :, ::-1].copy()
    refs = bank['images']
    error = np.abs(refs[:,:,0].astype(np.int16)-query[0]).mean(axis=(2,3)).min(axis=1)
    chosen = np.argsort(error)[:5]
    yy,xx = np.indices(query.shape[1:],dtype=np.float32)
    grid = np.dstack((xx,yy))
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST)
    dis.setFinestScale(0)
    votes = []
    for g in chosen:
        strengths = []
        for first in (0,2):
            roles = refs[g,first:first+2].astype(np.float32)
            # Both hypotheses share the placement, measurement area and alignment.
            masks = bank['masks'][g,first:first+2].max(axis=0).astype(np.float32)/255.
            anchor_votes = []
            for anchor in (0,-1):
                placement = roles[:,anchor].mean(axis=0).astype(np.uint8)
                warp = grid+dis.calc(placement,query[anchor],None)
                observed = np.float32([cv2.remap(q,warp,None,cv2.INTER_LINEAR,
                                                 borderMode=cv2.BORDER_REPLICATE) for q in query])
                anchor_votes.append(paired_motion_advantage(roles,observed,masks))
            strengths.append(anchor_votes)
        votes.append(np.concatenate(strengths,axis=1))
    # Each alignment needs two reference cameras. The clearest early and
    # late views may differ when the supporting finger slides behind the driver.
    early,late = np.maximum(0.,np.sort(votes,axis=0)[-2])
    scores = np.sqrt(early*late)
    return scores[[2,3,0,1]] if reflected else scores


def supported_candidate(obs, start, bank, pair_votes):
    """The paired classifier nominates a digit; a second measurement tests that nomination."""
    index = int(np.argmax(pair_votes))
    if len(np.flatnonzero(pair_votes==pair_votes[index]))!=1:
        return None,0.
    onset = obs['numbers'][start]
    if not any(t and abs(t[0]-onset)<=1 for t in (obs.get('measured'),obs.get('corner_start'))):
        return None,0.
    windows = np.array([support_scores(obs,i,bank) for i in range(max(0,start-1),start+2)])
    sustained = np.minimum(windows[:-1],windows[1:]).max(axis=0)
    advantage = sustained[index] - np.delete(sustained,index).max()
    return DIGITS[index],float(max(0.,advantage))


def contacting_side(frames, chains, layer, digits):
    """Track skin from preparation to release near each competing anatomical pad."""
    centers, vectors, shift, pitch = layer
    if not len(centers) or pitch <= 0:
        return None
    first = frames[1]
    gray = [cv2.cvtColor(im, cv2.COLOR_RGB2GRAY) for im in frames]
    skin = [tip_features(im)[:,:,0] > .22 for im in frames]
    h,w = first.shape[:2]
    scale = np.array([w/96, h/64])
    centers, vectors, shift = centers*scale, vectors*scale, shift*scale
    pitch *= scale.mean()
    yy,xx = np.ogrid[:h,:w]
    lk = dict(winSize=(9,9),maxLevel=2)
    contacts = []
    for digit in digits:
        pads = .75*chains[:,digit,2]+.25*chains[:,digit,1]
        distance = np.hypot(xx-pads[1,0], yy-pads[1,1])
        points = np.argwhere(skin[1] & (distance < .8*pitch) & (xx%2==0) & (yy%2==0))
        near = np.linalg.norm(centers-pads[1],axis=1)
        if len(points)<4 or near.min()>1.25*pitch:
            continue
        seeds = np.float32(points[:,::-1]).reshape(-1,1,2)
        # Verify that at least two joints can be traced back to the proposed
        # pre-contact chain, including a distal joint or the tip.
        joints = np.float32(chains[1,digit])[:,None]
        prep,ok,_ = cv2.calcOpticalFlowPyrLK(gray[1],gray[0],joints,None,**lk)
        back,seen,_ = cv2.calcOpticalFlowPyrLK(gray[0],gray[1],prep,None,**lk)
        stable = ((ok & seen).ravel().astype(bool)
                  & (np.linalg.norm(back-joints,axis=2).ravel()<.6)
                  & (np.linalg.norm(prep[:,0]-chains[0,digit],axis=1)<.5*pitch))
        if stable.sum()<2:
            continue
        valid = np.ones(len(seeds),bool)
        for index in (0,2):
            tracked,ok,_ = cv2.calcOpticalFlowPyrLK(gray[1],gray[index],seeds,None,**lk)
            back,seen,_ = cv2.calcOpticalFlowPyrLK(gray[index],gray[1],tracked,None,**lk)
            x,y = np.rint(tracked[:,0]).astype(int).T
            valid &= (ok & seen).ravel().astype(bool) & (np.linalg.norm(back-seeds,axis=2).ravel()<.6)
            valid &= (x>=0)&(y>=0)&(x<w)&(y<h)&skin[index][y.clip(0,h-1),x.clip(0,w-1)]
            valid &= np.linalg.norm(tracked[:,0]-pads[index],axis=1)<pitch
        if valid.sum()<4:
            continue
        speed = np.median((tracked-seeds)[valid,0],axis=0)-shift
        motion = vectors[near.argmin()]
        step, travel = np.linalg.norm(speed), np.linalg.norm(motion)
        if travel>=.025*pitch and .45*travel<=step<=2.5*travel and speed@motion>=.8*step*travel:
            contacts.append(digit)
    return contacts[0] if len(contacts)==1 else None
