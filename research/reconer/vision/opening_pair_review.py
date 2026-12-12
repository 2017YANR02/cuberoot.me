"""Compare index and middle finger motion under shared temporal registrations."""
import json
from pathlib import Path

import cv2
import numpy as np

from joint_crops import load_rgb
from opening_surface_flow import recovered_contact
from opening_templates import pad_comotion, registration_image

DIGITS = ('L2', 'L3', 'R2', 'R3')
PHASES = np.array([-2,0,2,5,8])


def neighboring_motion(a, b, scale, pitch):
    """Verify local sticker velocities independently of the upstream layer assignment."""
    keys = sorted(a.keys() & b.keys())
    empty = (np.empty((0,2)),np.empty((0,2)),np.zeros(2),pitch)
    if len(keys)<5:
        return empty
    xy = np.float32([a[k] for k in keys])*scale
    target = np.float32([b[k] for k in keys])*scale
    delta = target-xy
    slow = np.linalg.norm(delta,axis=1)<.10*pitch
    if slow.sum()<3 or cv2.contourArea(cv2.convexHull(xy[slow].astype(np.float32)))<.4*pitch**2:
        return empty
    body,inliers = cv2.estimateAffinePartial2D(xy[slow],target[slow],method=cv2.RANSAC,ransacReprojThreshold=.045*pitch)
    if body is None or inliers.sum()<3:
        return empty
    anchors=xy[slow][inliers.ravel().astype(bool)].astype(np.float32)
    if cv2.contourArea(cv2.convexHull(anchors))<.4*pitch**2:
        return empty
    residual = target-(xy@body[:,:2].T+body[:,2])
    length = np.linalg.norm(residual,axis=1)
    gap = np.linalg.norm(xy[:,None]-xy[None,:],axis=2)
    diff = np.linalg.norm(residual[:,None]-residual[None,:],axis=2)
    aligned = residual@residual.T > .65*length[:,None]*length[None,:]
    matched = ((gap>.25*pitch)&(gap<2.5*pitch)&aligned &
               (length[:,None]>.065*pitch)&(length[None,:]>.065*pitch) &
               (diff<.10*pitch+.45*np.minimum(length[:,None],length[None,:]))).any(axis=1)
    # Remove the common body drift from both the skin and sticker velocities.
    shift = np.median(delta[slow][inliers.ravel().astype(bool)],axis=0)
    return xy[matched],delta[matched]-shift,shift,pitch


def surface_sites(distal, pad):
    """Select separated visible tissue near the labelled pad, in registration coordinates."""
    coverage = cv2.resize(distal.astype(np.float32),(96,64),interpolation=cv2.INTER_AREA)
    y,x = np.nonzero(coverage >= .55)
    points = np.column_stack([x,y])
    sites = []
    for idx in np.argsort(np.linalg.norm(points-pad,axis=1)):
        point = points[idx]
        if np.linalg.norm(point-pad)>12:
            break
        if all(np.linalg.norm(point-other)>=2.5 for other in sites):
            sites.append(point)
            if len(sites)==3:
                break
    return (sites+[[-20,-20]]*3)[:3]


def build_pairs(records, *, distal_motion=False, surface_flow=False):
    groups, cameras = {}, {}
    for rec in records:
        digit = rec.get('driver')
        if digit not in DIGITS:
            continue
        folder = Path(rec['directory'])
        mask_path = folder/'frontmost.npz'
        # The local comparison needs supervision of which finger surface is
        # actually in front; joint projections alone do not supply this.
        if not mask_path.exists() or not (folder/'contact.json').is_file():
            continue
        rows = json.loads((folder/'labels.json').read_text())
        contact = json.loads((folder/'contact.json').read_text())
        moving = np.flatnonzero(np.abs(np.diff([r['degree'] for r in rows]))>.001)
        if not len(moving):
            continue
        phases = np.clip(int(moving[0])+PHASES,0,len(rows)-1)
        code = 100 + 10*(digit[0]=='R') + int(digit[1])
        with np.load(mask_path,allow_pickle=False) as data:
            if 'distal' not in data:
                continue
            front,distal = data['mask'][phases],data['distal'][phases]
        masks, images, sites, tips = [], [], [], []
        contact_sites = []
        for i,k in enumerate(phases):
            rgb = load_rgb(folder/f"{rows[k]['frame']:03}.png")
            image = registration_image(rgb)
            pair = np.isin(front[i], [code,code+(1 if digit[1]=='2' else -1)])
            masks.append(cv2.resize(pair.astype(np.uint8),(96,64),interpolation=cv2.INTER_NEAREST))
            images.append(image)
            if distal_motion:
                visible_tip = ((front[i] == code) & (distal[i] == code)).astype(np.float32)
                coverage = cv2.resize(visible_tip, image.shape[::-1], interpolation=cv2.INTER_AREA)
                # Keep the skin outline and its immediate boundary during registration.
                tips.append(cv2.dilate(np.uint8(coverage * 255), np.ones((3, 3), np.uint8)))
            if i in (1,2):
                pad = np.array(contact[k]['pixel'])*[96,64]/np.array(rgb.shape[1::-1])
                sites.append(surface_sites((distal[i]==code)&(front[i]==code),pad))
            if surface_flow and i in (1,2,3):
                rival = 3 if digit[1]=='2' else 2
                rival_code = code + rival - int(digit[1])
                hand = np.asarray(rows[k]['hands'][digit[0]])
                other_pad = .75*hand[4*rival,:2] + .25*hand[4*rival-1,:2]
                scale = np.array([96,64])/np.array(rgb.shape[1::-1])
                active = surface_sites((distal[i]==code)&(front[i]==code), np.array(contact[k]['pixel'])*scale)
                other = surface_sites((distal[i]==rival_code)&(front[i]==rival_code), other_pad*scale)
                contact_sites.append([active,other])
        group = rec.get('pairGroup',rec['group'])
        if cameras.setdefault(group,rec["group"]) != rec["group"]:
            raise ValueError(f"Paired surface group spans multiple cameras: {group}")
        entry = groups.setdefault(group,{})
        if digit in entry:
            raise ValueError(f'Duplicate finger in reference group {group}')
        entry[digit] = images,masks,sites,tips,contact_sites
    complete = [g for g,r in groups.items() if set(r)==set(DIGITS)]
    if len(complete)<2:
        raise ValueError('Need at least two independent four-finger surface reference groups')
    fields = [('images', np.uint8), ('masks', np.uint8), ('sites', np.float32)]
    if distal_motion:
        fields.append(('distal_masks', np.uint8))
    if surface_flow:
        fields.append(('contact_sites', np.float32))
    return {k:np.asarray([[groups[g][d][i] for d in DIGITS] for g in complete],dtype=t)
            for i,(k,t) in enumerate(fields)} | {'groups':np.asarray(complete), 'cameras':np.asarray([cameras[g] for g in complete])}


def distal_trajectory(query, references, masks, grid, flow):
    """Compare each fingertip's approach and release in a shared late-frame alignment."""
    # Both roles and all exposures must share one warp. A separate optical
    # warp for each finger could make its movement fit either hypothesis.
    later = 3  # five exposures after the estimated onset
    common = np.mean(references[:, later], axis=0).astype(np.uint8)
    warp = grid + flow.calc(common, query[later], None)
    aligned = np.float32([cv2.remap(q, warp, None, cv2.INTER_LINEAR,
                                    borderMode=cv2.BORDER_REPLICATE) for q in query])
    region = masks.max(axis=0).astype(np.float32) / 255
    losses = []
    for early, late in ((0, 2), (1, later), (2, 4)):
        weight = np.maximum(region[early], region[late])
        motion = references[:, late] - references[:, early]
        # Pixels differing between the two motions carry evidence of identity.
        weight *= np.minimum(np.abs(motion[0] - motion[1]), 48)
        difference = (aligned[late] - aligned[early]) - motion
        mass = weight.sum()
        losses.append(np.sum(np.abs(difference) * weight, axis=(1, 2)) / max(mass, 1.))
    return np.asarray(losses).T


def pair_features(obs, start, bank, exclude=None):
    idx = np.clip(start+PHASES,0,len(obs['registration'])-1)
    query = np.asarray([obs['registration'][i] for i in idx])
    refs = bank['images']
    costs = np.mean(np.abs(refs[:,:,1].astype(np.int16)-query[1]),axis=(2,3))
    eligible = np.flatnonzero(bank['cameras']!=exclude) if exclude is not None else np.arange(len(refs))
    if not len(eligible):
        raise ValueError('No independent surface references')
    chosen = eligible[np.argsort(costs[eligible].min(axis=1))[:5]]
    weights = 1 / np.maximum(costs[chosen].min(axis=1),1.)**3
    yy,xx = np.indices(query.shape[1:],dtype=np.float32)
    grid = np.dstack([xx,yy])
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST)
    dis.setFinestScale(0)
    group_features, sites = [], []
    for g in chosen:
        features = []
        for first in (0,2):
            references = refs[g,first:first+2].astype(np.float32)
            a,b = references
            common = ((a[1]+b[1])/2).astype(np.uint8)
            warp = grid+dis.calc(common,query[1],None)
            aligned = np.float32([cv2.remap(q,warp,None,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE) for q in query])
            region = bank['masks'][g,first:first+2].max(axis=0)
            # Shared warp and identical weights for both fingers prevent one
            # hypothesis winning merely by deforming or hiding its own patch.
            contrast = np.minimum(np.abs(a-b),64)*region
            denom = np.maximum(contrast.sum(axis=(1,2)),1)
            temporal_region = np.maximum(contrast[1],contrast[-1])
            distal = (distal_trajectory(query, references,
                                        bank['distal_masks'][g, first:first+2], grid, dis)
                      if 'distal_masks' in bank else ([], []))
            for image, distal_cost in zip((a,b), distal):
                residual = aligned-image
                losses = (np.abs(residual)*contrast).sum(axis=(1,2))/denom
                trajectory = np.sum(np.abs(residual[-1]-residual[1])*temporal_region)/max(1.,temporal_region.sum())
                features.append([*losses,trajectory,np.abs(residual).mean(),*distal_cost])
            for digit in (first,first+1):
                phase_points=[]
                for phase in range(2):
                    points=bank['sites'][g,digit,phase].astype(int)
                    valid=(points[:,0]>=0)&(points[:,0]<96)&(points[:,1]>=0)&(points[:,1]<64)
                    mapped=np.full(points.shape,-20.,dtype=np.float32)
                    mapped[valid]=warp[points[valid,1],points[valid,0]]
                    phase_points.append(mapped)
                sites.append(phase_points)
        group_features.append(features)
    costs=np.asarray(group_features)
    relative=(costs[:,[1,0,3,2]]-costs)/np.maximum(costs[:,[1,0,3,2]]+costs,1.)
    # At +2 a pad can become visible after an occluded first exposure. Transfer
    # the reference's visible region at that phase and start a fresh RGB track.
    sites=np.asarray(sites)
    def contact_support(motion):
        tracking = dict(obs, local_layer=motion)
        contact = []
        for phase, offset in enumerate((0, 2)):
            points = sites[:, phase].reshape(-1, 2)
            measured = pad_comotion(tracking, min(start + offset, len(motion)), points)
            contact.append(measured.reshape(len(chosen), 4, 3).max(axis=2))
        return np.average(np.maximum(*contact), axis=0, weights=weights)

    support = contact_support(obs['local_layer'])
    neighbors = contact_support(obs['neighbor_layer'])
    mean=np.average(costs,axis=0,weights=weights)
    comparative=np.average(relative,axis=0,weights=weights)
    columns = [mean,comparative,mean.min(axis=0)-mean,np.median(relative,axis=0),support,neighbors]
    verified = np.maximum(support,neighbors)
    if 'contact_sites' in bank:
        extra, contact = recovered_contact(obs,start,query,bank,chosen,weights,grid,dis)
        columns.extend([verified,extra])
        verified = np.maximum(verified,contact)
    return np.column_stack([*columns,verified])


def verify(base, base_scores, extra, support, threshold, margin, *, distal_motion=False, previous_votes=None):
    """Keep established decisions unless a supported adjacent finger wins decisively."""
    order=np.argsort(-extra)
    best,second=order[:2]
    if extra[best]<threshold or extra[best]-extra[second]<margin:
        # A previous abstention may hide a stable runner-up conflict with the
        # initial classifier. Allow agreement of both temporal comparisons only
        # when each favors the same finger and local skin motion is sustained.
        if distal_motion and base is None and previous_votes is not None and support[best]>=.75:
            previous_order = np.argsort(-previous_votes)
            if (previous_order[0] == best and min(extra[best],previous_votes[best]) >= .5
                    and extra[best]-extra[second] >= .30
                    and previous_votes[best]-previous_votes[previous_order[1]] >= .30):
                return DIGITS[best]
        return base
    digit=DIGITS[best]
    if base==digit:
        return base
    # Weaker votes need repeated local skin/sticker agreement. Support is
    # already scaled by the number of verified intervals, up to two.
    if extra[best]<.80 and support[best]<.75:
        return base
    if not (base_scores[best]>0 or support[best]>=.25):
        return base
    if base is None:
        return digit
    initial = DIGITS.index(base)
    lead = base_scores[initial]-base_scores[best]
    if base_scores[initial]>=.80:
        return base
    if base[0]!=digit[0]:
        if (distal_motion and extra[best]>=.85 and extra[best]-extra[initial]>=.65
                and support[best]>=.75):
            return digit
        return base
    if extra[initial]>.25:
        return base
    # A supported, opposing vote casts doubt on a weak initial identity.
    # Abstain when the independent margin cannot overcome the initial margin.
    if extra[best]-extra[initial] < max(margin,lead):
        return None
    return digit
